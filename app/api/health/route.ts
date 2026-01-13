import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function GET() {
  const envCheck = {
    hasSupabaseUrl: !!process.env.SUPABASE_URL,
    hasSupabaseKey: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
    hasOpenAIKey: !!process.env.OPENAI_API_KEY,
  };

  const allPresent = Object.values(envCheck).every((v) => v === true);

  return NextResponse.json({
    status: allPresent ? 'healthy' : 'missing_env_vars',
    environment: envCheck,
    timestamp: new Date().toISOString(),
  }, {
    status: allPresent ? 200 : 503,
  });
}
