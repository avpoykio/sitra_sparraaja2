import { z } from 'zod';

// Re-export FIXED_SLIDE_TITLES from constants for convenience
export { FIXED_SLIDE_TITLES } from './constants';

// ============================================================================
// MISSING CODES (validation)
// ============================================================================
export const MISSING_CODES = [
  'CORE_NOT_ONE_SENTENCE',
  'BULLETS_TOO_MANY',
  'BULLETS_TOO_FEW',
  'METRIC_MISSING',
  'METRIC_NOT_CONCRETE',
  'BASELINE_MISSING',
  'TARGET_MISSING',
  'CONFIDENCE_MISSING',
  'SCOPE_UNCLEAR',
  'TARGET_GROUP_MISSING',
  'PROMISE_MISSING',
  'WHY_NOW_MISSING',
  'PROBLEM_NOT_CONCRETE',
  'EVIDENCE_MISSING',
  'PROCESS_STEP_MISSING',
  'BEFORE_STATE_MISSING',
  'CHANGE_NOT_DESCRIBED',
  'OWNER_MISSING',
  'MVP_MISSING',
  'USER_FLOW_MISSING',
  'IMPACT_CHAIN_BROKEN',
  'BENEFITS_MISSING',
  'COSTS_MISSING',
  'ASSUMPTIONS_MISSING',
  'PLAN_0_30_MISSING',
  'PLAN_30_90_MISSING',
  'PLAN_31_60_MISSING',
  'PLAN_61_90_MISSING',
  'SCALING_LOGIC_MISSING',
  'SHARED_CAPABILITIES_MISSING',
  'RISKS_MISSING',
  'NEXT_ASK_MISSING',
  'HYPE_LANGUAGE',
] as const;

export type MissingCode = (typeof MISSING_CODES)[number];

// ============================================================================
// METRIC SCHEMA
// ============================================================================
export const MetricSchema = z.object({
  name: z.string().min(1),
  value_type: z.enum(['range', 'single_value', 'assumption']),
  time_horizon: z.enum(['week', 'quarter', 'year']),
  baseline: z.string(),
  target: z.string(),
  confidence: z.enum(['low', 'medium', 'high']),
});

export type Metric = z.infer<typeof MetricSchema>;

// ============================================================================
// SLIDE SCHEMA
// ============================================================================
export const SlideSchema = z.object({
  index: z.number().int().min(1).max(10),
  title: z.string().min(1),
  core: z.string().min(1), // ONE sentence
  bullets: z.array(z.string()).min(1).max(3),
  metric: MetricSchema,
  notes: z.string().nullable(),
});

export type Slide = z.infer<typeof SlideSchema>;

// ============================================================================
// DECK META SCHEMA
// ============================================================================
export const DeckMetaSchema = z.object({
  title: z.string().min(1),
  one_liner: z.string().min(1), // "We do X for Y so that Z changes."
  target_group: z.string().min(1),
  organisation_name: z.string().min(1),
  context_notes: z.string().nullable(),
});

export type DeckMeta = z.infer<typeof DeckMetaSchema>;

// ============================================================================
// FULL DECK SCHEMA
// ============================================================================
export const DeckSchema = z.object({
  meta: DeckMetaSchema,
  slides: z.array(SlideSchema).length(10),
  gate_tag: z.enum(['Gate 0', 'Gate 1', 'Gate 2']),
  validation_questions: z.array(z.string()).min(3).max(6),
});

export type Deck = z.infer<typeof DeckSchema>;

// ============================================================================
// VALIDATION RESULT SCHEMA
// ============================================================================
export const ValidationResultSchema = z.object({
  passes_minimum: z.boolean(),
  grade: z.enum(['Satisfactory', 'Good', 'Excellent']),
  missing: z.array(z.enum(MISSING_CODES)).min(0).max(6),
  suggestions: z.array(z.string()).min(0).max(6),
  rewrite_prompt: z.string(),
});

export type ValidationResult = z.infer<typeof ValidationResultSchema>;

// ============================================================================
// HELPER: Parse deck or throw
// ============================================================================
export const parseDeckOrThrow = (data: unknown): Deck => {
  const result = DeckSchema.safeParse(data);
  if (!result.success) {
    throw new Error(`Invalid deck JSON: ${result.error.message}`);
  }
  return result.data;
};

// ============================================================================
// HELPER: Parse validation or throw
// ============================================================================
export const parseValidationOrThrow = (data: unknown): ValidationResult => {
  const result = ValidationResultSchema.safeParse(data);
  if (!result.success) {
    throw new Error(`Invalid validation JSON: ${result.error.message}`);
  }
  return result.data;
};

// ============================================================================
// HELPER: Parse single slide or throw
// ============================================================================
export const parseSlideOrThrow = (data: unknown): Slide => {
  const result = SlideSchema.safeParse(data);
  if (!result.success) {
    throw new Error(`Invalid slide JSON: ${result.error.message}`);
  }
  return result.data;
};

// ============================================================================
// JSON SCHEMA EXPORTS (for OpenAI structured outputs)
// Flat schemas without $ref/$defs as required
// ============================================================================

export const MetricJsonSchema = {
  type: 'object' as const,
  properties: {
    name: { type: 'string' as const },
    value_type: { type: 'string' as const, enum: ['range', 'single_value', 'assumption'] },
    time_horizon: { type: 'string' as const, enum: ['week', 'quarter', 'year'] },
    baseline: { type: 'string' as const },
    target: { type: 'string' as const },
    confidence: { type: 'string' as const, enum: ['low', 'medium', 'high'] },
  },
  required: ['name', 'value_type', 'time_horizon', 'baseline', 'target', 'confidence'],
  additionalProperties: false,
};

export const SlideJsonSchema = {
  type: 'object' as const,
  properties: {
    index: { type: 'integer' as const, minimum: 1, maximum: 10 },
    title: { type: 'string' as const },
    core: { type: 'string' as const },
    bullets: { type: 'array' as const, items: { type: 'string' as const }, minItems: 1, maxItems: 3 },
    metric: MetricJsonSchema,
    notes: { type: ['string', 'null'] as const },
  },
  required: ['index', 'title', 'core', 'bullets', 'metric', 'notes'],
  additionalProperties: false,
};

export const DeckJsonSchema = {
  type: 'object' as const,
  properties: {
    meta: {
      type: 'object' as const,
      properties: {
        title: { type: 'string' as const },
        one_liner: { type: 'string' as const },
        target_group: { type: 'string' as const },
        organisation_name: { type: 'string' as const },
        context_notes: { type: ['string', 'null'] as const },
      },
      required: ['title', 'one_liner', 'target_group', 'organisation_name', 'context_notes'],
      additionalProperties: false,
    },
    slides: {
      type: 'array' as const,
      items: SlideJsonSchema,
      minItems: 10,
      maxItems: 10,
    },
    gate_tag: { type: 'string' as const, enum: ['Gate 0', 'Gate 1', 'Gate 2'] },
    validation_questions: {
      type: 'array' as const,
      items: { type: 'string' as const },
      minItems: 3,
      maxItems: 6,
    },
  },
  required: ['meta', 'slides', 'gate_tag', 'validation_questions'],
  additionalProperties: false,
};

export const ValidationJsonSchema = {
  type: 'object' as const,
  properties: {
    passes_minimum: { type: 'boolean' as const },
    grade: { type: 'string' as const, enum: ['Satisfactory', 'Good', 'Excellent'] },
    missing: {
      type: 'array' as const,
      items: { type: 'string' as const, enum: MISSING_CODES },
      minItems: 0,
      maxItems: 6,
    },
    suggestions: {
      type: 'array' as const,
      items: { type: 'string' as const },
      minItems: 0,
      maxItems: 6,
    },
    rewrite_prompt: { type: 'string' as const },
  },
  required: ['passes_minimum', 'grade', 'missing', 'suggestions', 'rewrite_prompt'],
  additionalProperties: false,
};
