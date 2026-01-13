import { NextRequest, NextResponse } from 'next/server';
import { getSessionById } from '@/lib/supabase';
import { requireSessionToken, hashTokenSha256 } from '@/lib/sessionLogic';
import { parseDeckOrThrow, parseValidationOrThrow } from '@/lib/schemas';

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

    // Parse validation if present
    let lastValidation = null;
    if (session.last_validation) {
      try {
        lastValidation = parseValidationOrThrow(session.last_validation);
      } catch {
        // Invalid validation stored, ignore
        lastValidation = null;
      }
    }

    return NextResponse.json({
      session_id: session.id,
      phase: session.phase,
      slide_index: session.slide_index,
      slide_iter: session.slide_iter,
      current_slide: currentSlide,
      question: session.last_question,
      last_validation: lastValidation,
      deck_preview: {
        meta: deck.meta,
        gate_tag: deck.gate_tag,
        slide_titles: deck.slides.map((s) => ({
          index: s.index,
          title: s.title,
          completed: s.index < session.slide_index,
          current: s.index === session.slide_index,
        })),
      },
      // Include full deck only if done
      deck: session.phase === 'done' ? deck : undefined,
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
