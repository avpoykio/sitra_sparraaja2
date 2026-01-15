import { createClient, SupabaseClient } from '@supabase/supabase-js';

// ============================================================================
// SUPABASE SERVER CLIENT (using service role key)
// ============================================================================

let supabaseInstance: SupabaseClient | null = null;

export const getSupabase = (): SupabaseClient => {
  if (supabaseInstance) {
    return supabaseInstance;
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables');
  }

  supabaseInstance = createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  return supabaseInstance;
};

// ============================================================================
// SESSION TYPE (matches DB schema)
// ============================================================================

// Slide input entry shape (user verbatim text per slide)
export interface SlideInputEntry {
  text: string;
  updated_at: string;
}

export type SlideInputs = Record<string, SlideInputEntry>;

export interface DeckSession {
  id: string;
  created_at: string;
  updated_at: string;
  access_token_hash: string;
  organisation_name: string;
  idea_raw: string;
  optional_context: string | null;
  deck: unknown; // JSONB, validated separately
  questions: unknown; // JSONB: { "1": "question for slide 1", "2": "...", ... }
  slide_index: number;
  slide_iter: number;
  max_slide_iter: number;
  phase: 'guided' | 'done';
  last_question: string;
  last_validation: unknown | null; // JSONB
  slide_states?: unknown | null; // JSONB (non-linear navigation)
  slide_inputs?: SlideInputs | null; // JSONB: user verbatim text per slide for narrative paragraphs
  // Lead capture fields (required for PDF download)
  contact_name?: string | null;
  contact_email?: string | null;
  contact_phone?: string | null;
  contact_organisation?: string | null;
  contact_captured_at?: string | null;
}

// ============================================================================
// DB HELPERS
// ============================================================================

export const createSession = async (data: {
  access_token_hash: string;
  organisation_name: string;
  idea_raw: string;
  optional_context: string | null;
  deck: unknown;
  questions: unknown;
  slide_index: number;
  slide_iter: number;
  max_slide_iter: number;
  phase: 'guided' | 'done';
  last_question: string;
  last_validation: unknown | null;
}): Promise<DeckSession> => {
  const supabase = getSupabase();

  const { data: session, error } = await supabase
    .from('deck_sessions')
    .insert(data)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create session: ${error.message}`);
  }

  return session as DeckSession;
};

export const getSessionById = async (id: string): Promise<DeckSession | null> => {
  const supabase = getSupabase();

  const { data: session, error } = await supabase
    .from('deck_sessions')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      // No rows returned
      return null;
    }
    throw new Error(`Failed to get session: ${error.message}`);
  }

  // #region agent log
  fetch('http://127.0.0.1:7243/ingest/94d7f813-b3f8-4b5c-9250-bd2fa9d7fd09',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'supabase.ts:getSessionById:result',message:'Session fetched - checking columns',data:{sessionId:id,hasSlideInputsField:'slide_inputs' in (session || {}),sessionKeys:Object.keys(session || {})},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H1-H4'})}).catch(()=>{});
  // #endregion

  return session as DeckSession;
};

export const updateSession = async (
  id: string,
  updates: Partial<Omit<DeckSession, 'id' | 'created_at' | 'updated_at'>>
): Promise<DeckSession> => {
  const supabase = getSupabase();

  // #region agent log
  fetch('http://127.0.0.1:7243/ingest/94d7f813-b3f8-4b5c-9250-bd2fa9d7fd09',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'supabase.ts:updateSession:entry',message:'updateSession called',data:{sessionId:id,updateKeys:Object.keys(updates),hasSlideInputs:'slide_inputs' in updates},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H1'})}).catch(()=>{});
  // #endregion

  const { data: session, error } = await supabase
    .from('deck_sessions')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    // #region agent log
    fetch('http://127.0.0.1:7243/ingest/94d7f813-b3f8-4b5c-9250-bd2fa9d7fd09',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'supabase.ts:updateSession:error',message:'Supabase update error',data:{errorCode:error.code,errorMessage:error.message,errorDetails:error.details,errorHint:error.hint,updateKeys:Object.keys(updates)},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H1-H2-H3'})}).catch(()=>{});
    // #endregion
    throw new Error(`Failed to update session: ${error.message}`);
  }

  // #region agent log
  fetch('http://127.0.0.1:7243/ingest/94d7f813-b3f8-4b5c-9250-bd2fa9d7fd09',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'supabase.ts:updateSession:success',message:'updateSession succeeded',data:{sessionId:id},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H1'})}).catch(()=>{});
  // #endregion

  return session as DeckSession;
};
