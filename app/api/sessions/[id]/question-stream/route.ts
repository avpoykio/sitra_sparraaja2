import { NextRequest, NextResponse } from 'next/server';
import { getSessionById, updateSession } from '@/lib/supabase';
import { parseDeckOrThrow } from '@/lib/schemas';
import { createQuestionStream } from '@/lib/openai';
import {
  requireSessionToken,
  hashTokenSha256,
  getLang,
  getLangFromDeck,
} from '@/lib/sessionLogic';

export const runtime = 'nodejs';

interface RouteParams {
  params: Promise<{ id: string }>;
}

interface StreamQuestionBody {
  slide_index: number;
  regenerate?: boolean;
}

const isValidSlideIndex = (value: unknown): value is number => {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 10;
};

/**
 * Stream a question for a specific slide.
 * Use this for real-time question generation with perceived instant response.
 * 
 * If regenerate=true, generates a fresh question even if one exists in cache.
 * Otherwise, returns cached question from the questions map.
 */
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

    const body = (await req.json()) as StreamQuestionBody;
    if (!isValidSlideIndex(body.slide_index)) {
      return NextResponse.json({ error: 'slide_index must be an integer between 1 and 10' }, { status: 400 });
    }

    const targetSlideIndex = body.slide_index;
    const regenerate = body.regenerate === true;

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

    // Check for cached question if not regenerating
    if (!regenerate) {
      const questions = session.questions as Record<string, string> | null;
      const cachedQuestion = questions?.[String(targetSlideIndex)];
      
      if (cachedQuestion) {
        // Return cached question as a simple response
        return NextResponse.json({ question: cachedQuestion, cached: true });
      }
    }

    // Get language
    const reqLang = getLang(req);
    const deckLang = getLangFromDeck(deck);
    const lang = reqLang || deckLang;

    // Create streaming response
    const stream = createQuestionStream(deck, targetSlideIndex, lang);

    // Also collect the full question to update the cache
    const encoder = new TextEncoder();
    const decoder = new TextDecoder();
    let fullQuestion = '';

    const transformStream = new TransformStream({
      transform(chunk, controller) {
        const text = decoder.decode(chunk, { stream: true });
        fullQuestion += text;
        controller.enqueue(chunk);
      },
      async flush() {
        // Update the questions cache after streaming is complete
        const questions = (session.questions as Record<string, string>) ?? {};
        questions[String(targetSlideIndex)] = fullQuestion.trim();
        
        await updateSession(id, {
          questions,
          last_question: targetSlideIndex === session.slide_index ? fullQuestion.trim() : session.last_question,
        });
      },
    });

    const reader = stream.getReader();
    const writer = transformStream.writable.getWriter();

    // Pipe the stream through the transform
    (async () => {
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) {
            await writer.close();
            break;
          }
          await writer.write(value);
        }
      } catch (error) {
        await writer.abort(error);
      }
    })();

    return new Response(transformStream.readable, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Transfer-Encoding': 'chunked',
        'Cache-Control': 'no-cache',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    console.error('Error streaming question:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { error: `Failed to stream question: ${message}` },
      { status: 500 }
    );
  }
}
