import { NextRequest, NextResponse } from 'next/server';
import { getSessionById, updateSession } from '@/lib/supabase';
import { requireSessionToken, hashTokenSha256 } from '@/lib/sessionLogic';

export const runtime = 'nodejs';

interface RouteParams {
  params: Promise<{ id: string }>;
}

interface LeadCaptureBody {
  name: string;
  email: string;
  phone: string;
  organisation: string;
}

const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

const isValidPhone = (phone: string): boolean => {
  // Allow various phone formats: +358..., 040..., etc.
  const phoneRegex = /^[+]?[\d\s\-().]{6,20}$/;
  return phoneRegex.test(phone);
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
    const body = (await req.json()) as LeadCaptureBody;

    // Validate required fields
    if (!body.name || typeof body.name !== 'string' || body.name.trim().length < 2) {
      return NextResponse.json({ error: 'Name is required (minimum 2 characters)' }, { status: 400 });
    }

    if (!body.email || typeof body.email !== 'string' || !isValidEmail(body.email.trim())) {
      return NextResponse.json({ error: 'Valid email is required' }, { status: 400 });
    }

    if (!body.phone || typeof body.phone !== 'string' || !isValidPhone(body.phone.trim())) {
      return NextResponse.json({ error: 'Valid phone number is required' }, { status: 400 });
    }

    if (!body.organisation || typeof body.organisation !== 'string' || body.organisation.trim().length < 2) {
      return NextResponse.json({ error: 'Organisation is required (minimum 2 characters)' }, { status: 400 });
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

    // Check if lead already captured (allow re-submission to update)
    const alreadyCaptured = Boolean(session.contact_captured_at);

    // Update session with lead details
    await updateSession(id, {
      contact_name: body.name.trim(),
      contact_email: body.email.trim().toLowerCase(),
      contact_phone: body.phone.trim(),
      contact_organisation: body.organisation.trim(),
      // Only set captured_at if not already set (preserve original timestamp)
      ...(alreadyCaptured ? {} : { contact_captured_at: new Date().toISOString() }),
    });

    return NextResponse.json({
      lead_captured: true,
      message: alreadyCaptured ? 'Contact details updated' : 'Contact details saved',
    });
  } catch (error) {
    console.error('Error capturing lead:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { error: `Failed to capture lead: ${message}` },
      { status: 500 }
    );
  }
}
