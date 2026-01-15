-- Migration: Add slide_inputs field for storing user's verbatim answers per slide
-- This enables showing narrative paragraphs in the final deck (key slides only)

-- Add the slide_inputs column with a default empty object
ALTER TABLE public.deck_sessions 
ADD COLUMN IF NOT EXISTS slide_inputs jsonb NOT NULL DEFAULT '{}'::jsonb;

-- Add a comment explaining the field
COMMENT ON COLUMN public.deck_sessions.slide_inputs IS 'User verbatim answers per slide. Format: {"1": {"text": "...", "updated_at": "..."}, ...}. Used for narrative paragraphs on key slides.';
