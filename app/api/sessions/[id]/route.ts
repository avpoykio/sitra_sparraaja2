import { NextRequest, NextResponse } from 'next/server';
import { getSessionById } from '@/lib/supabase';
import { requireSessionToken, hashTokenSha256, ensureSlideStates } from '@/lib/sessionLogic';
import { parseDeckOrThrow } from '@/lib/schemas';

export const runtime = 'nodejs';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    // Require session token
    let token: string;
    try {
      token = requireSessionToken(req);
    } catch {
      return NextResponse.json({ error: 'Missing session token' }, { status: 401 });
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

    // Parse and validate deck
    const deck = parseDeckOrThrow(session.deck);
    const currentSlide = deck.slides.find((s) => s.index === session.slide_index);

    const slideStates = ensureSlideStates({
      raw: session.slide_states,
      legacy_slide_index: session.slide_index,
      legacy_slide_iter: session.slide_iter,
      legacy_last_validation: session.last_validation,
    });

    const currentState = slideStates[String(session.slide_index)];
    const lastValidation = currentState?.last_validation ?? null;

    // Check if lead has been captured (for PDF download gating)
    const leadCaptured = Boolean(session.contact_captured_at);

    return NextResponse.json({
      session_id: session.id,
      phase: session.phase,
      slide_index: session.slide_index,
      slide_iter: currentState?.iter ?? session.slide_iter,
      current_slide: currentSlide,
      question: session.last_question,
      last_validation: lastValidation,
      slide_states: slideStates,
      deck_preview: {
        meta: deck.meta,
        gate_tag: deck.gate_tag,
        slide_titles: deck.slides.map((s) => ({
          index: s.index,
          title: s.title,
          completed: slideStates[String(s.index)]?.completed ?? false,
          current: s.index === session.slide_index,
        })),
      },
      // Include full deck in guided mode too (enables rendering any slide's current content)
      deck,
      // Lead capture status for PDF download gating
      lead_captured: leadCaptured,
      // User verbatim inputs per slide (for narrative paragraphs)
      slide_inputs: session.slide_inputs ?? {},
    });
  } catch (error) {
    console.error('Error getting session:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { error: `Failed to get session: ${message}` },
      { status: 500 }
    );
  }
}
