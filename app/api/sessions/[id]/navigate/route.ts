import { NextRequest, NextResponse } from 'next/server';
import { getSessionById, updateSession } from '@/lib/supabase';
import { parseDeckOrThrow } from '@/lib/schemas';
import {
  requireSessionToken,
  hashTokenSha256,
  ensureSlideStates,
} from '@/lib/sessionLogic';

export const runtime = 'nodejs';

interface RouteParams {
  params: Promise<{ id: string }>;
}

interface NavigateBody {
  target_slide_index: number;
}

const isValidSlideIndex = (value: unknown): value is number => {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 10;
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

    const body = (await req.json()) as NavigateBody;
    if (!isValidSlideIndex(body.target_slide_index)) {
      return NextResponse.json({ error: 'target_slide_index must be an integer between 1 and 10' }, { status: 400 });
    }

    const targetSlideIndex = body.target_slide_index;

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

    // Parse deck
    const deck = parseDeckOrThrow(session.deck);

    // Ensure slide states exist (backward compatible)
    const slideStates = ensureSlideStates({
      raw: session.slide_states,
      legacy_slide_index: session.slide_index,
      legacy_slide_iter: session.slide_iter,
      legacy_last_validation: session.last_validation,
    });

    const stateForTarget = slideStates[String(targetSlideIndex)];
    const lastValidationForTarget = stateForTarget?.last_validation ?? null;

    // Get cached question from pre-generated questions
    const questions = session.questions as Record<string, string> | null;
    const question = questions?.[String(targetSlideIndex)] ?? '';

    // If question is missing (shouldn't happen with new sessions), return error
    if (!question) {
      console.warn(`Missing cached question for slide ${targetSlideIndex}`);
      return NextResponse.json(
        { error: 'Question not found for this slide. Please refresh the session.' },
        { status: 500 }
      );
    }

    await updateSession(id, {
      slide_index: targetSlideIndex,
      slide_iter: stateForTarget?.iter ?? 0,
      last_question: question,
      last_validation: lastValidationForTarget,
      slide_states: slideStates,
    });

    const currentSlide = deck.slides.find((s) => s.index === targetSlideIndex);

    return NextResponse.json({
      session_id: session.id,
      phase: session.phase,
      slide_index: targetSlideIndex,
      slide_iter: stateForTarget?.iter ?? 0,
      current_slide: currentSlide,
      question,
      last_validation: lastValidationForTarget,
      slide_states: slideStates,
      deck_preview: {
        meta: deck.meta,
        gate_tag: deck.gate_tag,
        slide_titles: deck.slides.map((s) => ({
          index: s.index,
          title: s.title,
          completed: slideStates[String(s.index)]?.completed ?? false,
          current: s.index === targetSlideIndex,
        })),
      },
      deck,
    });
  } catch (error) {
    console.error('Error navigating session:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { error: `Failed to navigate session: ${message}` },
      { status: 500 }
    );
  }
}

