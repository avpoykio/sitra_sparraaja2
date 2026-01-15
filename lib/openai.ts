import OpenAI from 'openai';
import {
  type Deck,
  type Slide,
  type ValidationResult,
  DeckJsonSchema,
  SlideJsonSchema,
  ValidationJsonSchema,
  parseDeckOrThrow,
  parseSlideOrThrow,
  parseValidationOrThrow,
} from './schemas';
import type { Language } from './constants';
import {
  buildSkeletonDeckPrompt,
  buildAskQuestionPrompt,
  buildValidateAnswerPrompt,
  buildUpdateSlidePrompt,
  buildFollowupQuestionPrompt,
  buildBenchmarkAnswerPrompt,
} from './prompts';

// ============================================================================
// OPENAI CLIENT
// ============================================================================

let openaiInstance: OpenAI | null = null;

const getOpenAI = (): OpenAI => {
  if (openaiInstance) {
    return openaiInstance;
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error('Missing OPENAI_API_KEY environment variable');
  }

  openaiInstance = new OpenAI({ apiKey });
  return openaiInstance;
};

// Model selection for performance optimization
const MODEL_FULL = 'gpt-4o'; // Full model for complex tasks (deck creation, slide updates)
const MODEL_FAST = 'gpt-4o-mini'; // Fast model for lighter tasks (questions, validation)

// ============================================================================
// RESPONSE CACHE (in-memory with TTL)
// ============================================================================

type CacheEntry<T> = {
  data: T;
  timestamp: number;
};

const DEFAULT_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

class ResponseCache<T> {
  private cache = new Map<string, CacheEntry<T>>();
  private ttlMs: number;

  constructor(ttlMs: number = DEFAULT_CACHE_TTL_MS) {
    this.ttlMs = ttlMs;
  }

  /**
   * Creates a hash key from the input parameters.
   * Uses a simple string concatenation for performance.
   */
  private createKey(...parts: (string | number)[]): string {
    return parts.join(':');
  }

  /**
   * Gets a cached value if it exists and is not expired.
   */
  get(key: string): T | null {
    const entry = this.cache.get(key);
    if (!entry) {
      return null;
    }

    const isExpired = Date.now() - entry.timestamp > this.ttlMs;
    if (isExpired) {
      this.cache.delete(key);
      return null;
    }

    return entry.data;
  }

  /**
   * Sets a value in the cache.
   */
  set(key: string, data: T): void {
    this.cache.set(key, { data, timestamp: Date.now() });

    // Cleanup old entries periodically (every 100 writes)
    if (this.cache.size % 100 === 0) {
      this.cleanup();
    }
  }

  /**
   * Creates a key from multiple parts.
   */
  key(...parts: (string | number)[]): string {
    return this.createKey(...parts);
  }

  /**
   * Removes expired entries from the cache.
   */
  private cleanup(): void {
    const now = Date.now();
    const entries = Array.from(this.cache.entries());
    for (const [key, entry] of entries) {
      if (now - entry.timestamp > this.ttlMs) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Clears all cache entries.
   */
  clear(): void {
    this.cache.clear();
  }

  /**
   * Gets cache statistics.
   */
  stats(): { size: number; ttlMs: number } {
    return { size: this.cache.size, ttlMs: this.ttlMs };
  }
}

// Separate caches for different response types
const questionCache = new ResponseCache<string>(5 * 60 * 1000); // 5 min TTL
const validationCache = new ResponseCache<ValidationResult>(2 * 60 * 1000); // 2 min TTL (shorter for dynamic content)

// Export for testing/debugging
export const getCacheStats = (): { questions: { size: number; ttlMs: number }; validations: { size: number; ttlMs: number } } => ({
  questions: questionCache.stats(),
  validations: validationCache.stats(),
});

export const clearCaches = (): void => {
  questionCache.clear();
  validationCache.clear();
};

// ============================================================================
// LLM CALL #1: CREATE SKELETON DECK
// ============================================================================

export const createSkeletonDeck = async (
  organisationName: string,
  ideaRaw: string,
  optionalContext: string | null,
  lang: Language
): Promise<Deck> => {
  const openai = getOpenAI();
  const prompt = buildSkeletonDeckPrompt(organisationName, ideaRaw, optionalContext, lang);

  const response = await openai.responses.parse({
    model: MODEL_FULL,
    input: [
      {
        role: 'system',
        content: 'You are a pitch deck creation assistant. Output valid JSON only.',
      },
      {
        role: 'user',
        content: prompt,
      },
    ],
    text: {
      format: {
        type: 'json_schema',
        name: 'deck',
        schema: DeckJsonSchema,
        strict: true,
      },
    },
    store: false,
  });

  // Extract the parsed output
  const outputText = response.output_text;
  const parsed = JSON.parse(outputText);
  
  // Validate with Zod
  return parseDeckOrThrow(parsed);
};

// ============================================================================
// LLM CALL #2: ASK QUESTION FOR SLIDE (plain text, with caching)
// ============================================================================

/**
 * Creates a cache key for a question based on slide content.
 * Questions are cached based on slide index, content hash, and language.
 */
const createQuestionCacheKey = (deck: Deck, slideIndex: number, lang: Language): string => {
  const slide = deck.slides.find((s) => s.index === slideIndex);
  if (!slide) {
    return questionCache.key('question', slideIndex, lang, 'no-slide');
  }
  // Include slide content in cache key so updated slides get fresh questions
  const contentHash = `${slide.core}:${slide.bullets.join(',')}:${slide.metric.confidence}`;
  return questionCache.key('question', slideIndex, lang, contentHash);
};

export const askQuestionForSlide = async (
  deck: Deck,
  slideIndex: number,
  lang: Language
): Promise<string> => {
  // Check cache first
  const cacheKey = createQuestionCacheKey(deck, slideIndex, lang);
  const cached = questionCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const openai = getOpenAI();
  const prompt = buildAskQuestionPrompt(deck, slideIndex, lang);

  const response = await openai.responses.create({
    model: MODEL_FAST,
    input: [
      {
        role: 'system',
        content: 'You are a pitch deck sparring coach. Output only the question text.',
      },
      {
        role: 'user',
        content: prompt,
      },
    ],
    store: false,
  });

  // Extract plain text from response
  const outputText = response.output_text;
  const question = outputText.trim();

  // Cache the result
  questionCache.set(cacheKey, question);

  return question;
};

// ============================================================================
// LLM CALL #2c: ASK FOLLOW-UP QUESTION (for revise flow - focused on missing)
// ============================================================================

/**
 * Generates a focused follow-up question that only asks about missing items.
 * Used in the revise flow to avoid contradictory or repetitive questions.
 */
export const askFollowupQuestion = async (
  deck: Deck,
  slideIndex: number,
  answer: string,
  missingCodes: string[],
  lang: Language
): Promise<string> => {
  // If no missing codes, fall back to regular question
  if (!missingCodes || missingCodes.length === 0) {
    return askQuestionForSlide(deck, slideIndex, lang);
  }

  const openai = getOpenAI();
  const prompt = buildFollowupQuestionPrompt(deck, slideIndex, answer, missingCodes, lang);

  const response = await openai.responses.create({
    model: MODEL_FAST,
    input: [
      {
        role: 'system',
        content: 'You are a pitch deck sparring coach. Output only the follow-up question text.',
      },
      {
        role: 'user',
        content: prompt,
      },
    ],
    store: false,
  });

  const outputText = response.output_text;
  return outputText.trim();
};

// ============================================================================
// LLM CALL #2b: ASK QUESTION FOR SLIDE (streaming version)
// ============================================================================

export type StreamingQuestionCallback = (chunk: string) => void;

export const askQuestionForSlideStreaming = async (
  deck: Deck,
  slideIndex: number,
  lang: Language,
  onChunk: StreamingQuestionCallback
): Promise<string> => {
  const openai = getOpenAI();
  const prompt = buildAskQuestionPrompt(deck, slideIndex, lang);

  const stream = await openai.chat.completions.create({
    model: MODEL_FAST,
    messages: [
      {
        role: 'system',
        content: 'You are a pitch deck sparring coach. Output only the question text.',
      },
      {
        role: 'user',
        content: prompt,
      },
    ],
    stream: true,
  });

  let fullText = '';
  for await (const chunk of stream) {
    const text = chunk.choices[0]?.delta?.content ?? '';
    if (text) {
      fullText += text;
      onChunk(text);
    }
  }

  return fullText.trim();
};

// ============================================================================
// Streaming Response Creator for API routes
// ============================================================================

export const createQuestionStream = (
  deck: Deck,
  slideIndex: number,
  lang: Language
): ReadableStream<Uint8Array> => {
  const encoder = new TextEncoder();

  return new ReadableStream({
    async start(controller) {
      try {
        await askQuestionForSlideStreaming(deck, slideIndex, lang, (chunk) => {
          controller.enqueue(encoder.encode(chunk));
        });
        controller.close();
      } catch (error) {
        controller.error(error);
      }
    },
  });
};

// ============================================================================
// PRE-FETCH: Fire-and-forget question generation for next slide
// ============================================================================

type PrefetchResult = {
  slideIndex: number;
  question: string;
};

// In-memory store for prefetched questions (shared across requests in same process)
const prefetchedQuestions = new Map<string, Promise<PrefetchResult>>();

/**
 * Pre-fetches a question for a slide without blocking.
 * Returns a cache key that can be used to retrieve the result later.
 * 
 * @param sessionId - Unique session identifier for cache key
 * @param deck - Current deck state
 * @param slideIndex - Slide to pre-fetch question for
 * @param lang - Language for the question
 * @returns Cache key for retrieving the prefetched question
 */
export const prefetchQuestionForSlide = (
  sessionId: string,
  deck: Deck,
  slideIndex: number,
  lang: Language
): string => {
  const cacheKey = `${sessionId}:${slideIndex}`;
  
  // Don't re-fetch if already in progress or cached
  if (prefetchedQuestions.has(cacheKey)) {
    return cacheKey;
  }

  // Start fetching in background (fire-and-forget)
  const fetchPromise = askQuestionForSlide(deck, slideIndex, lang)
    .then((question) => ({ slideIndex, question }))
    .catch((error) => {
      console.error(`Prefetch failed for slide ${slideIndex}:`, error);
      // Remove from cache on failure so it can be retried
      prefetchedQuestions.delete(cacheKey);
      throw error;
    });

  prefetchedQuestions.set(cacheKey, fetchPromise);
  
  // Auto-cleanup after 5 minutes to prevent memory leaks
  setTimeout(() => {
    prefetchedQuestions.delete(cacheKey);
  }, 5 * 60 * 1000);

  return cacheKey;
};

/**
 * Retrieves a prefetched question if available, otherwise fetches it normally.
 */
export const getPrefetchedQuestionOrFetch = async (
  sessionId: string,
  deck: Deck,
  slideIndex: number,
  lang: Language
): Promise<string> => {
  const cacheKey = `${sessionId}:${slideIndex}`;
  const cached = prefetchedQuestions.get(cacheKey);
  
  if (cached) {
    try {
      const result = await cached;
      prefetchedQuestions.delete(cacheKey); // Consume the prefetched result
      return result.question;
    } catch {
      // Prefetch failed, fall through to normal fetch
    }
  }
  
  // No prefetch available, fetch normally
  return askQuestionForSlide(deck, slideIndex, lang);
};

// ============================================================================
// LLM CALL #3: VALIDATE ANSWER (with caching for identical answers)
// ============================================================================

/**
 * Creates a cache key for validation based on slide and answer.
 * Validations are cached so re-submitting the same answer is instant.
 */
const createValidationCacheKey = (deck: Deck, slideIndex: number, answer: string, lang: Language): string => {
  const slide = deck.slides.find((s) => s.index === slideIndex);
  if (!slide) {
    return validationCache.key('validation', slideIndex, lang, answer.slice(0, 100));
  }
  // Include answer in cache key - same answer for same slide = same validation
  return validationCache.key('validation', slideIndex, lang, answer.slice(0, 200));
};

export const validateAnswer = async (
  deck: Deck,
  slideIndex: number,
  answer: string,
  lang: Language
): Promise<ValidationResult> => {
  // Check cache first
  const cacheKey = createValidationCacheKey(deck, slideIndex, answer, lang);
  const cached = validationCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const openai = getOpenAI();
  const prompt = buildValidateAnswerPrompt(deck, slideIndex, answer, lang);

  const response = await openai.responses.parse({
    model: MODEL_FAST,
    input: [
      {
        role: 'system',
        content: 'You are a strict pitch deck validator. Output valid JSON only.',
      },
      {
        role: 'user',
        content: prompt,
      },
    ],
    text: {
      format: {
        type: 'json_schema',
        name: 'validation',
        schema: ValidationJsonSchema,
        strict: true,
      },
    },
    store: false,
  });

  const outputText = response.output_text;
  const parsed = JSON.parse(outputText);
  
  const result = parseValidationOrThrow(parsed);

  // Cache the result
  validationCache.set(cacheKey, result);

  return result;
};

// ============================================================================
// LLM CALL #4: UPDATE ONE SLIDE (Optimized: returns single slide, merged locally)
// ============================================================================

export const updateOneSlide = async (
  deck: Deck,
  slideIndex: number,
  answer: string,
  validation: ValidationResult,
  forced: boolean,
  lang: Language
): Promise<Deck> => {
  const openai = getOpenAI();
  const prompt = buildUpdateSlidePrompt(deck, slideIndex, answer, validation, forced, lang);

  const response = await openai.responses.parse({
    model: MODEL_FULL,
    input: [
      {
        role: 'system',
        content: 'You are a pitch deck updater. Output valid JSON for a single slide only.',
      },
      {
        role: 'user',
        content: prompt,
      },
    ],
    text: {
      format: {
        type: 'json_schema',
        name: 'slide',
        schema: SlideJsonSchema,
        strict: true,
      },
    },
    store: false,
  });

  const outputText = response.output_text;
  const parsed = JSON.parse(outputText);
  
  // Parse and validate the single slide
  const updatedSlide: Slide = parseSlideOrThrow(parsed);
  
  // Merge the updated slide back into the deck
  const mergedSlides = deck.slides.map((s) =>
    s.index === slideIndex ? updatedSlide : s
  );
  
  return {
    ...deck,
    slides: mergedSlides,
  };
};

// ============================================================================
// LLM CALL #5: GENERATE BENCHMARK ANSWER (for dev "Fill with AI" button)
// ============================================================================

/**
 * Generates an optimal benchmark answer for a slide.
 * Used by the "Fill with AI" dev button to auto-fill the answer textarea.
 */
export const generateBenchmarkAnswer = async (
  deck: Deck,
  slideIndex: number,
  lang: Language
): Promise<string> => {
  const openai = getOpenAI();
  const prompt = buildBenchmarkAnswerPrompt(deck, slideIndex, lang);

  const response = await openai.responses.create({
    model: MODEL_FULL,
    input: [
      {
        role: 'system',
        content: 'You are an expert pitch deck coach. Output only the benchmark answer text.',
      },
      {
        role: 'user',
        content: prompt,
      },
    ],
    store: false,
  });

  const outputText = response.output_text;
  return outputText.trim();
};
