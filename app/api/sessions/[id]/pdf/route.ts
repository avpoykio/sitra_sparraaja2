import { NextRequest, NextResponse } from 'next/server';
import { getSessionById, type SlideInputs } from '@/lib/supabase';
import { requireSessionToken, hashTokenSha256 } from '@/lib/sessionLogic';
import { parseDeckOrThrow } from '@/lib/schemas';
import { generateDeckPdf } from '@/lib/pdf/deckPdf';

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

    // Check if lead has been captured (required for PDF download)
    if (!session.contact_captured_at) {
      return NextResponse.json(
        { error: 'Contact details required before PDF download' },
        { status: 403 }
      );
    }

    // Parse and validate deck
    const deck = parseDeckOrThrow(session.deck);

    // Get slide inputs for narrative paragraphs
    const slideInputs = (session.slide_inputs as SlideInputs) ?? {};

    // Generate PDF with slide inputs
    const pdfBuffer = await generateDeckPdf(deck, slideInputs);

    // Create filename from deck title (sanitized)
    const sanitizedTitle = deck.meta.title
      .replace(/[^a-zA-Z0-9\s-]/g, '')
      .replace(/\s+/g, '_')
      .substring(0, 50);
    const filename = `${sanitizedTitle}_deck.pdf`;

    // Return PDF response
    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': pdfBuffer.length.toString(),
      },
    });
  } catch (error) {
    console.error('Error generating PDF:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { error: `Failed to generate PDF: ${message}` },
      { status: 500 }
    );
  }
}
