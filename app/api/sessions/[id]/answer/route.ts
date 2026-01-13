import { NextRequest, NextResponse } from 'next/server';
import { getSessionById, updateSession } from '@/lib/supabase';
import { validateAnswer, updateOneSlide, askQuestionForSlide } from '@/lib/openai';
import {
  requireSessionToken,
  hashTokenSha256,
  getLang,
  getLangFromDeck,
  mergeUpdatedSlide,
  ensureSlideStates,
} from '@/lib/sessionLogic';
import { parseDeckOrThrow, type Deck } from '@/lib/schemas';

export const runtime = 'nodejs';

interface RouteParams {
  params: Promise<{ id: string }>;
}

interface AnswerBody {
  answer: string;
  slide_index?: number;
}

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    // Require session token
    let token: string;
    try {
      token = requireSessionToken(req);
    } catch {
      return NextResponse.json({ error: 'Missing session token' }, { status: 401 });
    }

    // Parse body
    const body = (await req.json()) as AnswerBody;
    if (!body.answer || typeof body.answer !== 'string') {
      return NextResponse.json({ error: 'answer is required' }, { status: 400 });
    }

    const answer = body.answer.trim();
    if (answer.length < 10) {
      return NextResponse.json(
        { error: 'Answer too short (minimum 10 characters)' },
        { status: 400 }
      );
    }

    // Get session from database
    const session = await getSessionById(id);
    if (!session) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    // Verify token
    const tokenHash = hashTokenSha256(token);
    if (session.access_token_hash !== tokenHash) {
      return NextResponse.json({ error: 'Invalid session token' }, { status: 401 });
    }

    // Check phase
    if (session.phase === 'done') {
      return NextResponse.json(
        { error: 'Session is already complete' },
        { status: 400 }
      );
    }

    // Parse deck
    const deck = parseDeckOrThrow(session.deck);
    const targetSlideIndex =
      typeof body.slide_index === 'number' && Number.isInteger(body.slide_index) && body.slide_index >= 1 && body.slide_index <= 10
        ? body.slide_index
        : session.slide_index;

    // Get language (from request or deck context)
    const reqLang = getLang(req);
    const deckLang = getLangFromDeck(deck);
    const lang = reqLang || deckLang;

    const slideStates = ensureSlideStates({
      raw: session.slide_states,
      legacy_slide_index: session.slide_index,
      legacy_slide_iter: session.slide_iter,
      legacy_last_validation: session.last_validation,
    });

    const stateKey = String(targetSlideIndex);
    const currentState = slideStates[stateKey] ?? { completed: false, iter: 0, last_validation: null };

    // LLM Call #3: Validate the answer
    const validation = await validateAnswer(deck, targetSlideIndex, answer, lang);

    // STATE MACHINE LOGIC
    if (!validation.passes_minimum && currentState.iter < session.max_slide_iter) {
      // REVISE: increment iter, store validation, keep same question
      const newIter = currentState.iter + 1;

      slideStates[stateKey] = {
        completed: currentState.completed,
        iter: newIter,
        last_validation: validation,
      };

      await updateSession(id, {
        slide_index: targetSlideIndex,
        slide_iter: newIter,
        last_validation: validation,
        slide_states: slideStates,
      });

      const currentSlide = deck.slides.find((s) => s.index === targetSlideIndex);

      return NextResponse.json({
        status: 'revise',
        validation,
        current_slide: currentSlide,
        question: session.last_question,
        slide_iter: newIter,
        max_slide_iter: session.max_slide_iter,
      });
    }

    // Either passes_minimum OR max retries exceeded
    const forced = !validation.passes_minimum && currentState.iter >= session.max_slide_iter;

    // LLM Call #4: Update the slide
    const updatedDeckFromLLM = await updateOneSlide(
      deck,
      targetSlideIndex,
      answer,
      validation,
      forced,
      lang
    );

    // Merge ONLY the updated slide to prevent drift
    const mergedDeck: Deck = mergeUpdatedSlide(deck, updatedDeckFromLLM, targetSlideIndex);
    const updatedSlide = mergedDeck.slides.find((s) => s.index === targetSlideIndex);

    // Mark this slide completed and reset its iter
    slideStates[stateKey] = {
      completed: true,
      iter: 0,
      last_validation: validation,
    };

    const allCompleted = Object.keys(slideStates).length >= 10
      ? Object.values(slideStates).every((s) => s.completed === true)
      : false;

    const nextPhase: 'guided' | 'done' = allCompleted ? 'done' : 'guided';

    // Keep user on the same slide after saving; refresh question for this slide
    const nextQuestion = await askQuestionForSlide(mergedDeck, targetSlideIndex, lang);

    await updateSession(id, {
      deck: mergedDeck,
      slide_index: targetSlideIndex,
      slide_iter: 0,
      phase: nextPhase,
      last_question: nextQuestion,
      last_validation: validation,
      slide_states: slideStates,
    });

    return NextResponse.json({
      status: nextPhase === 'done' ? 'done' : 'saved',
      validation,
      forced,
      slide_index: targetSlideIndex,
      updated_slide: updatedSlide,
      current_slide: updatedSlide,
      question: nextQuestion,
      slide_iter: 0,
      slide_states: slideStates,
      deck_preview: {
        meta: mergedDeck.meta,
        gate_tag: mergedDeck.gate_tag,
        slide_titles: mergedDeck.slides.map((s) => ({
          index: s.index,
          title: s.title,
          completed: slideStates[String(s.index)]?.completed ?? false,
          current: s.index === targetSlideIndex,
        })),
      },
      deck: nextPhase === 'done' ? mergedDeck : undefined,
    });
  } catch (error) {
    console.error('Error processing answer:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { error: `Failed to process answer: ${message}` },
      { status: 500 }
    );
  }
}
