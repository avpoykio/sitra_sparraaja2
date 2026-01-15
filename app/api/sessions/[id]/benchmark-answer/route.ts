import { NextRequest, NextResponse } from 'next/server';
import { getSessionById } from '@/lib/supabase';
import { generateBenchmarkAnswer } from '@/lib/openai';
import {
  requireSessionToken,
  hashTokenSha256,
  getLang,
  getLangFromDeck,
} from '@/lib/sessionLogic';
import { parseDeckOrThrow } from '@/lib/schemas';

export const runtime = 'nodejs';

interface RouteParams {
  params: Promise<{ id: string }>;
}

interface BenchmarkBody {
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

    // Parse body (optional slide_index override)
    let body: BenchmarkBody = {};
    try {
      body = (await req.json()) as BenchmarkBody;
    } catch {
      // Body is optional, ignore parse errors
    }

    // Parse deck
    const deck = parseDeckOrThrow(session.deck);

    // Determine slide index (from body or session default)
    const slideIndex =
      typeof body.slide_index === 'number' &&
      Number.isInteger(body.slide_index) &&
      body.slide_index >= 1 &&
      body.slide_index <= 10
        ? body.slide_index
        : session.slide_index;

    // Get language (from request or deck context)
    const reqLang = getLang(req);
    const deckLang = getLangFromDeck(deck);
    const lang = reqLang || deckLang;

    // Generate the benchmark answer
    const answer = await generateBenchmarkAnswer(deck, slideIndex, lang);

    return NextResponse.json({ answer });
  } catch (error) {
    console.error('Error generating benchmark answer:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { error: `Failed to generate benchmark answer: ${message}` },
      { status: 500 }
    );
  }
}
