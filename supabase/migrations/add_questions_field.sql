-- Migration: Add questions field for cached slide questions
-- This enables instant navigation by pre-generating all questions upfront

-- Add the questions column with a default empty object
ALTER TABLE public.deck_sessions 
ADD COLUMN IF NOT EXISTS questions jsonb NOT NULL DEFAULT '{}'::jsonb;

-- Add index for faster JSON queries (optional but recommended)
CREATE INDEX IF NOT EXISTS idx_deck_sessions_questions ON public.deck_sessions USING GIN (questions);

-- Add a comment explaining the field
COMMENT ON COLUMN public.deck_sessions.questions IS 'Pre-generated questions for all slides, cached for instant navigation. Format: {"1": "question text", "2": "...", ...}';
