-- IdeaSparraaja: Supabase schema for deck_sessions
-- Run this in your Supabase SQL editor or via CLI migration

-- 1. Create the deck_sessions table
CREATE TABLE IF NOT EXISTS public.deck_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  -- Session access: store only sha256 hash of token
  access_token_hash text NOT NULL,

  -- Initial inputs
  organisation_name text NOT NULL,
  idea_raw text NOT NULL,
  optional_context text,

  -- The full deck JSON (strict schema validated by server)
  deck jsonb NOT NULL,

  -- Pre-generated questions for all slides (cached for instant navigation)
  questions jsonb NOT NULL DEFAULT '{}'::jsonb,

  -- Non-linear navigation state (per-slide completion + iter + validation)
  slide_states jsonb NOT NULL DEFAULT '{}'::jsonb,

  -- State machine
  slide_index int NOT NULL DEFAULT 1 CHECK (slide_index >= 1 AND slide_index <= 10),
  slide_iter int NOT NULL DEFAULT 0,
  max_slide_iter int NOT NULL DEFAULT 4,
  phase text NOT NULL DEFAULT 'guided' CHECK (phase IN ('guided', 'done')),

  -- Last question asked and validation result
  last_question text NOT NULL,
  last_validation jsonb
);

-- 2. Trigger to auto-update updated_at on row change
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS deck_sessions_updated_at ON public.deck_sessions;
CREATE TRIGGER deck_sessions_updated_at
  BEFORE UPDATE ON public.deck_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 3. Index for fast lookup by id (already pk) and optional by token hash
CREATE INDEX IF NOT EXISTS idx_deck_sessions_token_hash ON public.deck_sessions (access_token_hash);

-- 4. RLS: enable but allow service role to bypass (we use service key server-side)
ALTER TABLE public.deck_sessions ENABLE ROW LEVEL SECURITY;

-- Allow service role full access (it bypasses RLS anyway). 
-- No policies for anon; the table is not exposed to anon users.
