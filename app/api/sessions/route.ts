import { NextRequest, NextResponse } from 'next/server';
import { createSession } from '@/lib/supabase';
import { createSkeletonDeck, askQuestionForSlide } from '@/lib/openai';
import { generateToken, hashTokenSha256, getLang, embedLangInContext } from '@/lib/sessionLogic';
import { parseDeckOrThrow } from '@/lib/schemas';

export const runtime = 'nodejs';

interface CreateSessionBody {
  organisation_name: string;
  idea_raw: string;
  optional_context?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as CreateSessionBody;

    // Validate required fields
    if (!body.organisation_name || typeof body.organisation_name !== 'string') {
      return NextResponse.json(
        { error: 'organisation_name is required' },
        { status: 400 }
      );
    }
    if (!body.idea_raw || typeof body.idea_raw !== 'string') {
      return NextResponse.json(
        { error: 'idea_raw is required' },
        { status: 400 }
      );
    }

    // Get language from request
    const lang = getLang(req);

    // Embed language in context for persistence
    const contextWithLang = embedLangInContext(body.optional_context || null, lang);

    // LLM Call #1: Create skeleton deck
    const skeletonDeck = await createSkeletonDeck(
      body.organisation_name,
      body.idea_raw,
      contextWithLang,
      lang
    );

    // Validate the deck
    const validatedDeck = parseDeckOrThrow(skeletonDeck);

    // LLM Call #2: Pre-generate ALL questions in parallel for instant navigation
    console.log('Pre-generating questions for all 10 slides...');
    const questionPromises = Array.from({ length: 10 }, (_, i) =>
      askQuestionForSlide(validatedDeck, i + 1, lang)
    );
    const allQuestions = await Promise.all(questionPromises);

    // Build questions map: { "1": "question for slide 1", "2": "...", ... }
    const questionsMap: Record<string, string> = {};
    allQuestions.forEach((question, index) => {
      questionsMap[String(index + 1)] = question;
    });

    const firstQuestion = questionsMap['1'];

    // Generate access token
    const token = generateToken();
    const tokenHash = hashTokenSha256(token);

    // Create session in database
    const session = await createSession({
      access_token_hash: tokenHash,
      organisation_name: body.organisation_name,
      idea_raw: body.idea_raw,
      optional_context: body.optional_context || null,
      deck: validatedDeck,
      questions: questionsMap,
      slide_index: 1,
      slide_iter: 0,
      max_slide_iter: 4,
      phase: 'guided',
      last_question: firstQuestion,
      last_validation: null,
    });

    // Return session info with token
    return NextResponse.json({
      session_id: session.id,
      token: token, // Client should store this
      slide_index: 1,
      current_slide: validatedDeck.slides[0],
      question: firstQuestion,
      deck_preview: {
        meta: validatedDeck.meta,
        gate_tag: validatedDeck.gate_tag,
        slide_titles: validatedDeck.slides.map((s) => ({ index: s.index, title: s.title })),
      },
    });
  } catch (error) {
    console.error('Error creating session:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { error: `Failed to create session: ${message}` },
      { status: 500 }
    );
  }
}
