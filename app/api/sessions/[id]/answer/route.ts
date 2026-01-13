import { NextRequest, NextResponse } from 'next/server';
import { getSessionById, updateSession } from '@/lib/supabase';
import { validateAnswer, updateOneSlide, askQuestionForSlide } from '@/lib/openai';
import {
  requireSessionToken,
  hashTokenSha256,
  getLang,
  getLangFromDeck,
  mergeUpdatedSlide,
} from '@/lib/sessionLogic';
import { parseDeckOrThrow, parseValidationOrThrow, type Deck } from '@/lib/schemas';

export const runtime = 'nodejs';

interface RouteParams {
  params: Promise<{ id: string }>;
}

interface AnswerBody {
  answer: string;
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
    const slideIndex = session.slide_index;

    // Get language (from request or deck context)
    const reqLang = getLang(req);
    const deckLang = getLangFromDeck(deck);
    const lang = reqLang || deckLang;

    // LLM Call #3: Validate the answer
    const validation = await validateAnswer(deck, slideIndex, answer, lang);

    // STATE MACHINE LOGIC
    if (!validation.passes_minimum && session.slide_iter < session.max_slide_iter) {
      // REVISE: increment iter, store validation, keep same question
      const newIter = session.slide_iter + 1;

      await updateSession(id, {
        slide_iter: newIter,
        last_validation: validation,
      });

      const currentSlide = deck.slides.find((s) => s.index === slideIndex);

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
    const forced = !validation.passes_minimum && session.slide_iter >= session.max_slide_iter;

    // LLM Call #4: Update the slide
    const updatedDeckFromLLM = await updateOneSlide(
      deck,
      slideIndex,
      answer,
      validation,
      forced,
      lang
    );

    // Merge ONLY the updated slide to prevent drift
    const mergedDeck: Deck = mergeUpdatedSlide(deck, updatedDeckFromLLM, slideIndex);
    const updatedSlide = mergedDeck.slides.find((s) => s.index === slideIndex);

    if (slideIndex < 10) {
      // ADVANCE to next slide
      const nextSlideIndex = slideIndex + 1;

      // LLM Call #2: Ask question for next slide
      const nextQuestion = await askQuestionForSlide(mergedDeck, nextSlideIndex, lang);

      await updateSession(id, {
        deck: mergedDeck,
        slide_index: nextSlideIndex,
        slide_iter: 0,
        last_question: nextQuestion,
        last_validation: validation,
      });

      const nextSlide = mergedDeck.slides.find((s) => s.index === nextSlideIndex);

      return NextResponse.json({
        status: 'advanced',
        validation,
        updated_slide: updatedSlide,
        next_slide: nextSlide,
        next_question: nextQuestion,
        slide_index: nextSlideIndex,
        forced,
        deck_preview: {
          meta: mergedDeck.meta,
          gate_tag: mergedDeck.gate_tag,
          slide_titles: mergedDeck.slides.map((s) => ({
            index: s.index,
            title: s.title,
            completed: s.index < nextSlideIndex,
            current: s.index === nextSlideIndex,
          })),
        },
      });
    }

    // DONE: last slide completed
    await updateSession(id, {
      deck: mergedDeck,
      slide_iter: 0,
      phase: 'done',
      last_validation: validation,
    });

    return NextResponse.json({
      status: 'done',
      validation,
      updated_slide: updatedSlide,
      deck: mergedDeck,
      forced,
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
