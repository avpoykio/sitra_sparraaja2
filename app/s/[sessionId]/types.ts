import type { Language } from '@/lib/constants';
import type { SlideInputs } from '@/lib/supabase';
import type { Slide, ValidationResult, Deck, MissingCode } from '@/lib/schemas';

export interface SlideTitle {
  index: number;
  title: string;
  completed?: boolean;
  current?: boolean;
}

export interface SessionState {
  session_id: string;
  phase: 'guided' | 'done';
  slide_index: number;
  slide_iter?: number;
  current_slide: Slide;
  question: string;
  last_validation: ValidationResult | null;
  slide_states?: unknown;
  deck_preview: {
    meta: {
      title: string;
      one_liner: string;
      target_group: string;
      organisation_name: string;
    };
    gate_tag: string;
    slide_titles: SlideTitle[];
  };
  deck?: Deck;
  lead_captured?: boolean;
  slide_inputs?: SlideInputs;
}

export type ProcessStep = {
  name: 'validate' | 'update' | 'ask' | 'save';
  ms: number;
  status: 'ok' | 'skipped';
};

export type ProcessInfo = {
  steps: ProcessStep[];
  rationale: string;
  diff: { before: Slide | null; after: Slide } | null;
};

export interface ChecklistItem {
  label: string;
  missingCodes: MissingCode[];
}

// Re-export types from other modules for convenience
export type { Language, Slide, ValidationResult, Deck, MissingCode, SlideInputs };
