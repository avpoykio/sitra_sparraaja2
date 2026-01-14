-- Migration: Add lead capture fields for PDF download gating
-- Users must provide contact details before downloading their deck as PDF

-- Add contact/lead capture columns
ALTER TABLE public.deck_sessions 
ADD COLUMN IF NOT EXISTS contact_name text,
ADD COLUMN IF NOT EXISTS contact_email text,
ADD COLUMN IF NOT EXISTS contact_phone text,
ADD COLUMN IF NOT EXISTS contact_organisation text,
ADD COLUMN IF NOT EXISTS contact_captured_at timestamptz;

-- Add index on contact_email for potential future queries/analytics
CREATE INDEX IF NOT EXISTS idx_deck_sessions_contact_email ON public.deck_sessions (contact_email);

-- Add comments explaining the fields
COMMENT ON COLUMN public.deck_sessions.contact_name IS 'Lead capture: user name (required for PDF download)';
COMMENT ON COLUMN public.deck_sessions.contact_email IS 'Lead capture: user email (required for PDF download)';
COMMENT ON COLUMN public.deck_sessions.contact_phone IS 'Lead capture: user phone (required for PDF download)';
COMMENT ON COLUMN public.deck_sessions.contact_organisation IS 'Lead capture: user organisation (required for PDF download)';
COMMENT ON COLUMN public.deck_sessions.contact_captured_at IS 'Timestamp when lead details were captured (null = not captured yet)';
