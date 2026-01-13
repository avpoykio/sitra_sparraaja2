import OpenAI from 'openai';
import {
  type Deck,
  type ValidationResult,
  DeckJsonSchema,
  ValidationJsonSchema,
  parseDeckOrThrow,
  parseValidationOrThrow,
} from './schemas';
import type { Language } from './constants';
import {
  buildSkeletonDeckPrompt,
  buildAskQuestionPrompt,
  buildValidateAnswerPrompt,
  buildUpdateSlidePrompt,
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

const MODEL = 'gpt-4o'; // Using gpt-4o as gpt-5 may not be available yet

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
    model: MODEL,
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
// LLM CALL #2: ASK QUESTION FOR SLIDE (plain text)
// ============================================================================

export const askQuestionForSlide = async (
  deck: Deck,
  slideIndex: number,
  lang: Language
): Promise<string> => {
  const openai = getOpenAI();
  const prompt = buildAskQuestionPrompt(deck, slideIndex, lang);

  const response = await openai.responses.create({
    model: MODEL,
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
  return outputText.trim();
};

// ============================================================================
// LLM CALL #3: VALIDATE ANSWER
// ============================================================================

export const validateAnswer = async (
  deck: Deck,
  slideIndex: number,
  answer: string,
  lang: Language
): Promise<ValidationResult> => {
  const openai = getOpenAI();
  const prompt = buildValidateAnswerPrompt(deck, slideIndex, answer, lang);

  const response = await openai.responses.parse({
    model: MODEL,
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
  
  return parseValidationOrThrow(parsed);
};

// ============================================================================
// LLM CALL #4: UPDATE ONE SLIDE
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
    model: MODEL,
    input: [
      {
        role: 'system',
        content: 'You are a pitch deck updater. Output valid JSON only.',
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

  const outputText = response.output_text;
  const parsed = JSON.parse(outputText);
  
  return parseDeckOrThrow(parsed);
};
