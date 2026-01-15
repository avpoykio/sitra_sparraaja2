import { NextRequest, NextResponse } from 'next/server';
import { getSessionById, updateSession, type SlideInputs } from '@/lib/supabase';
import { validateAnswer, updateOneSlide, askQuestionForSlide, prefetchQuestionForSlide } from '@/lib/openai';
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

type ProcessStep = {
  name: 'validate' | 'update' | 'ask' | 'save';
  ms: number;
  status: 'ok' | 'skipped';
};

type ProcessPayload = {
  steps: ProcessStep[];
  rationale: string;
  diff: { before: unknown; after: unknown } | null;
};

interface RouteParams {
  params: Promise<{ id: string }>;
}

interface AnswerBody {
  answer: string;
  slide_index?: number;
}

const nowMs = (): number => Date.now();

const buildRationale = (args: {
  lang: 'fi' | 'sv';
  forced: boolean;
  passesMinimum: boolean;
  missing: string[];
  beforeConfidence?: string;
  afterConfidence?: string;
}): string => {
  const { lang, forced, passesMinimum, missing, beforeConfidence, afterConfidence } = args;

  const missingPart =
    missing.length > 0
      ? lang === 'fi'
        ? `Puuttui vielä: ${missing.join(', ')}.`
        : `Saknas fortfarande: ${missing.join(', ')}.`
      : lang === 'fi'
      ? 'Minimikriteerit täyttyivät.'
      : 'Minimikraven uppfylldes.';

  const forcedPart = forced
    ? lang === 'fi'
      ? 'Päivitys tehtiin silti (maksimiyritykset täyttyivät), ja puutteet on hyvä täydentää myöhemmin.'
      : 'Uppdateringen gjordes ändå (max antal försök uppnåddes), och det som saknas bör kompletteras senare.'
    : '';

  const confidencePart =
    beforeConfidence && afterConfidence && beforeConfidence !== afterConfidence
      ? lang === 'fi'
        ? `Mittarin varmuus muuttui: ${beforeConfidence} → ${afterConfidence}.`
        : `Säkerheten för mätaren ändrades: ${beforeConfidence} → ${afterConfidence}.`
      : afterConfidence
      ? lang === 'fi'
        ? `Mittarin varmuus: ${afterConfidence}.`
        : `Säkerhet för mätaren: ${afterConfidence}.`
      : '';

  if (!passesMinimum && !forced) {
    return lang === 'fi'
      ? `Tarkistin vastauksesi minimikriteerejä vasten. ${missingPart}`
      : `Jag kontrollerade ditt svar mot minimikraven. ${missingPart}`;
  }

  return lang === 'fi'
    ? `Tarkistin vastauksesi minimikriteerejä vasten. ${missingPart} Päivitin dian ydinviestin, bulletit ja mittarin vastaamaan syötettäsi. ${confidencePart} ${forcedPart}`.trim()
    : `Jag kontrollerade ditt svar mot minimikraven. ${missingPart} Jag uppdaterade kärnmeningen, punkterna och mätaren för att matcha din input. ${confidencePart} ${forcedPart}`.trim();
};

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

    // Store the user's verbatim answer in slide_inputs (for narrative paragraphs)
    const existingSlideInputs: SlideInputs = (session.slide_inputs as SlideInputs) ?? {};
    const updatedSlideInputs: SlideInputs = {
      ...existingSlideInputs,
      [stateKey]: {
        text: answer,
        updated_at: new Date().toISOString(),
      },
    };

    // #region agent log
    fetch('http://127.0.0.1:7243/ingest/94d7f813-b3f8-4b5c-9250-bd2fa9d7fd09',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'answer/route.ts:prepareSlideInputs',message:'Preparing slide_inputs update',data:{slideKey:stateKey,existingSlideInputsKeys:Object.keys(existingSlideInputs),sessionHasSlideInputs:'slide_inputs' in session,sessionSlideInputsValue:session.slide_inputs},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H1-H4'})}).catch(()=>{});
    // #endregion

    // LLM Call #3: Validate the answer
    const validateStart = nowMs();
    const validation = await validateAnswer(deck, targetSlideIndex, answer, lang);
    const validateMs = nowMs() - validateStart;

    // STATE MACHINE LOGIC
    if (!validation.passes_minimum && currentState.iter < session.max_slide_iter) {
      // REVISE: increment iter, store validation, keep same question
      const newIter = currentState.iter + 1;

      slideStates[stateKey] = {
        completed: currentState.completed,
        iter: newIter,
        last_validation: validation,
      };

      const saveStart = nowMs();
      await updateSession(id, {
        slide_index: targetSlideIndex,
        slide_iter: newIter,
        last_validation: validation,
        slide_states: slideStates,
        slide_inputs: updatedSlideInputs,
      });
      const saveMs = nowMs() - saveStart;

      const currentSlide = deck.slides.find((s) => s.index === targetSlideIndex);

      const process: ProcessPayload = {
        steps: [
          { name: 'validate', ms: validateMs, status: 'ok' },
          { name: 'update', ms: 0, status: 'skipped' },
          { name: 'ask', ms: 0, status: 'skipped' },
          { name: 'save', ms: saveMs, status: 'ok' },
        ],
        rationale: buildRationale({
          lang,
          forced: false,
          passesMinimum: false,
          missing: validation.missing,
        }),
        diff: null,
      };

      return NextResponse.json({
        status: 'revise',
        validation,
        current_slide: currentSlide,
        question: session.last_question,
        slide_iter: newIter,
        max_slide_iter: session.max_slide_iter,
        process,
        slide_inputs: updatedSlideInputs,
      });
    }

    // Either passes_minimum OR max retries exceeded
    const forced = !validation.passes_minimum && currentState.iter >= session.max_slide_iter;

    // LLM Call #4: Update the slide
    const beforeSlide = deck.slides.find((s) => s.index === targetSlideIndex) ?? null;
    const updateStart = nowMs();
    const updatedDeckFromLLM = await updateOneSlide(
      deck,
      targetSlideIndex,
      answer,
      validation,
      forced,
      lang
    );
    const updateMs = nowMs() - updateStart;

    // Merge ONLY the updated slide to prevent drift
    const mergedDeck: Deck = mergeUpdatedSlide(deck, updatedDeckFromLLM, targetSlideIndex);
    const updatedSlide = mergedDeck.slides.find((s) => s.index === targetSlideIndex);
    if (!updatedSlide) {
      throw new Error(`Updated slide ${targetSlideIndex} not found after merge`);
    }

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
    const askStart = nowMs();
    const nextQuestion = await askQuestionForSlide(mergedDeck, targetSlideIndex, lang);
    const askMs = nowMs() - askStart;

    // Pre-fetch questions for adjacent slides in the background (fire-and-forget)
    // This speeds up navigation to next/previous slides
    if (targetSlideIndex < 10) {
      prefetchQuestionForSlide(id, mergedDeck, targetSlideIndex + 1, lang);
    }
    if (targetSlideIndex > 1) {
      prefetchQuestionForSlide(id, mergedDeck, targetSlideIndex - 1, lang);
    }

    const saveStart = nowMs();
    await updateSession(id, {
      deck: mergedDeck,
      slide_index: targetSlideIndex,
      slide_iter: 0,
      phase: nextPhase,
      last_question: nextQuestion,
      last_validation: validation,
      slide_states: slideStates,
      slide_inputs: updatedSlideInputs,
    });
    const saveMs = nowMs() - saveStart;

    const process: ProcessPayload = {
      steps: [
        { name: 'validate', ms: validateMs, status: 'ok' },
        { name: 'update', ms: updateMs, status: 'ok' },
        { name: 'ask', ms: askMs, status: 'ok' },
        { name: 'save', ms: saveMs, status: 'ok' },
      ],
      rationale: buildRationale({
        lang,
        forced,
        passesMinimum: validation.passes_minimum,
        missing: validation.missing,
        beforeConfidence: beforeSlide?.metric?.confidence,
        afterConfidence: updatedSlide.metric.confidence,
      }),
      diff: beforeSlide ? { before: beforeSlide, after: updatedSlide } : { before: null, after: updatedSlide },
    };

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
      process,
      slide_inputs: updatedSlideInputs,
    });
  } catch (error) {
    console.error('Error processing answer:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    // #region agent log
    fetch('http://127.0.0.1:7243/ingest/94d7f813-b3f8-4b5c-9250-bd2fa9d7fd09',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'answer/route.ts:catch',message:'Caught error in answer route',data:{errorMessage:message,errorStack:error instanceof Error ? error.stack : undefined,errorName:error instanceof Error ? error.name : undefined},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H1-H2-H3-H4'})}).catch(()=>{});
    // #endregion
    return NextResponse.json(
      { error: `Failed to process answer: ${message}` },
      { status: 500 }
    );
  }
}
