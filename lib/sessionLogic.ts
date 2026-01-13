import { createHash, randomBytes } from 'crypto';
import type { NextRequest } from 'next/server';
import type { Deck, Slide, ValidationResult } from './schemas';
import { parseValidationOrThrow } from './schemas';
import { DEFAULT_LANGUAGE, type Language } from './constants';

// ============================================================================
// TOKEN GENERATION & HASHING
// ============================================================================

/**
 * Generate a cryptographically random token (32 bytes, hex encoded = 64 chars)
 */
export const generateToken = (): string => {
  return randomBytes(32).toString('hex');
};

/**
 * Hash a token using SHA-256 (hex encoded)
 */
export const hashTokenSha256 = (token: string): string => {
  return createHash('sha256').update(token).digest('hex');
};

// ============================================================================
// REQUEST HELPERS
// ============================================================================

/**
 * Extract session token from request headers or query params.
 * Priority: x-session-token header > t query param
 */
export const getSessionToken = (req: NextRequest): string | null => {
  // Check header first
  const headerToken = req.headers.get('x-session-token');
  if (headerToken) {
    return headerToken;
  }

  // Fallback to query param
  const url = new URL(req.url);
  const queryToken = url.searchParams.get('t');
  return queryToken;
};

/**
 * Require session token or throw 401
 */
export const requireSessionToken = (req: NextRequest): string => {
  const token = getSessionToken(req);
  if (!token) {
    throw new Error('Missing session token');
  }
  return token;
};

/**
 * Get language from request (query param or header)
 * Priority: lang query param > x-lang header > default
 */
export const getLang = (req: NextRequest): Language => {
  const url = new URL(req.url);
  const queryLang = url.searchParams.get('lang');
  if (queryLang === 'fi' || queryLang === 'sv') {
    return queryLang;
  }

  const headerLang = req.headers.get('x-lang');
  if (headerLang === 'fi' || headerLang === 'sv') {
    return headerLang;
  }

  return DEFAULT_LANGUAGE;
};

// ============================================================================
// DECK MERGE HELPERS
// ============================================================================

/**
 * Merge only the updated slide from a new deck into the old deck.
 * This prevents accidental drift in other slides from LLM responses.
 */
export const mergeUpdatedSlide = (
  oldDeck: Deck,
  updatedDeck: Deck,
  slideIndex: number
): Deck => {
  // Find the updated slide (1-indexed in schema)
  const updatedSlide = updatedDeck.slides.find((s) => s.index === slideIndex);
  if (!updatedSlide) {
    throw new Error(`Updated slide with index ${slideIndex} not found in LLM response`);
  }

  // Create new slides array with only the target slide replaced
  const newSlides: Slide[] = oldDeck.slides.map((slide) => {
    if (slide.index === slideIndex) {
      return updatedSlide;
    }
    return slide;
  });

  return {
    ...oldDeck,
    slides: newSlides,
    // Keep old meta/gate_tag/validation_questions unchanged
  };
};

// ============================================================================
// LANGUAGE EXTRACTION FROM DECK
// ============================================================================

/**
 * Extract language from deck context_notes (we embed LANG=fi|sv there)
 */
export const getLangFromDeck = (deck: Deck): Language => {
  const notes = deck.meta.context_notes;
  if (!notes) return DEFAULT_LANGUAGE;

  const match = notes.match(/LANG=(fi|sv)/);
  if (match) {
    return match[1] as Language;
  }

  return DEFAULT_LANGUAGE;
};

/**
 * Embed language into context_notes
 */
export const embedLangInContext = (
  optionalContext: string | null | undefined,
  lang: Language
): string => {
  const langTag = `LANG=${lang}`;
  if (!optionalContext) {
    return langTag;
  }
  return `${optionalContext}\n${langTag}`;
};

// ============================================================================
// SLIDE STATES (non-linear navigation)
// ============================================================================

export type SlideState = {
  completed: boolean;
  iter: number;
  last_validation: ValidationResult | null;
};

export type SlideStates = Record<string, SlideState>;

const isObjectRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
};

const safeParseValidation = (value: unknown): ValidationResult | null => {
  if (!value) return null;
  try {
    return parseValidationOrThrow(value);
  } catch {
    return null;
  }
};

const defaultSlideState = (): SlideState => ({
  completed: false,
  iter: 0,
  last_validation: null,
});

/**
 * Ensure slide_states exists and is safe to use.
 * Also bootstraps legacy sessions (where "progress" was inferred via slide_index/slide_iter/last_validation).
 */
export const ensureSlideStates = (args: {
  raw: unknown;
  legacy_slide_index: number;
  legacy_slide_iter?: number;
  legacy_last_validation?: unknown | null;
}): SlideStates => {
  const { raw, legacy_slide_index, legacy_slide_iter, legacy_last_validation } = args;

  const initial: SlideStates = {};
  for (let i = 1; i <= 10; i += 1) {
    initial[String(i)] = defaultSlideState();
  }

  // Check if slide_states is truly empty (legacy session)
  const isLegacySession = !isObjectRecord(raw) || Object.keys(raw).length === 0;

  // Apply explicit stored state first (if any)
  if (isObjectRecord(raw)) {
    for (let i = 1; i <= 10; i += 1) {
      const key = String(i);
      const rawState = raw[key];
      if (!isObjectRecord(rawState)) continue;

      const completed = typeof rawState.completed === 'boolean' ? rawState.completed : initial[key].completed;
      const iter = typeof rawState.iter === 'number' && Number.isFinite(rawState.iter) ? rawState.iter : initial[key].iter;
      const last_validation = safeParseValidation(rawState.last_validation);

      initial[key] = {
        completed,
        iter: Math.max(0, Math.floor(iter)),
        last_validation,
      };
    }
  }

  // Legacy bootstrap: ONLY run if this is a truly legacy session (slide_states was empty)
  if (isLegacySession) {
    for (let i = 1; i <= 10; i += 1) {
      const key = String(i);
      if (i < legacy_slide_index) {
        initial[key].completed = true;
      }
    }

    // Legacy current slide iter/validation
    const legacyKey = String(legacy_slide_index);
    if (legacy_slide_iter !== undefined && Number.isFinite(legacy_slide_iter)) {
      initial[legacyKey].iter = Math.max(0, Math.floor(legacy_slide_iter));
    }

    if (legacy_last_validation) {
      initial[legacyKey].last_validation = safeParseValidation(legacy_last_validation);
    }
  }

  return initial;
};
