import { FIXED_SLIDE_TITLES, SLIDE_MINIMUM_CHECKLISTS, SLIDE_TITLES_BY_LANGUAGE, type Language } from './constants';
import { MISSING_CODES, type Deck, type ValidationResult } from './schemas';

// ============================================================================
// LANGUAGE-SPECIFIC INSTRUCTIONS
// ============================================================================

const LANG_INSTRUCTIONS: Record<Language, string> = {
  fi: 'Vastaa AINA suomeksi. Käytä selkeää, yksinkertaista suomen kieltä ilman jargonia.',
  sv: 'Svara ALLTID på svenska. Använd ett tydligt, enkelt språk utan jargong.',
};

// ============================================================================
// A) CREATE SKELETON DECK PROMPT
// ============================================================================

export const buildSkeletonDeckPrompt = (
  organisationName: string,
  ideaRaw: string,
  optionalContext: string | null,
  lang: Language
): string => {
  const slideTitles = SLIDE_TITLES_BY_LANGUAGE[lang];
  const slideTitlesFormatted = slideTitles.map((t, i) => `${i + 1}. ${t}`).join('\n');

  return `You are an expert pitch deck coach. ${LANG_INSTRUCTIONS[lang]}

Create a skeleton pitch deck for the following idea. This is an early-stage "Gate 0" deck with placeholders that will be refined through guided sparring.

ORGANISATION: ${organisationName}
IDEA: ${ideaRaw}
${optionalContext ? `ADDITIONAL CONTEXT: ${optionalContext}` : ''}

REQUIREMENTS:
1. Create exactly 10 slides with these FIXED titles (in order):
${slideTitlesFormatted}

2. For each slide:
   - "core": ONE clear sentence summarizing the slide's main point (placeholder is OK)
   - "bullets": 1-3 bullet points elaborating (can be placeholders like "[To be defined through sparring]")
   - "metric": Use value_type="assumption" and confidence="low" for all metrics at this stage
   - "notes": null (will be filled during validation if needed)

3. For "meta":
   - "title": A compelling deck title
   - "one_liner": Format as "We do X for Y so that Z changes."
   - "target_group": Who benefits from this idea
   - "organisation_name": "${organisationName}"
   - "context_notes": Include any provided context

4. Set gate_tag to "Gate 0"

5. Generate 3-6 validation_questions that would help validate this idea

STRICT RULES:
- NO hype language (avoid "revolutionary", "game-changing", "disruptive", etc.)
- Be honest about uncertainties
- Use concrete language, not buzzwords
- All text must be in ${lang === 'fi' ? 'Finnish' : 'Swedish'}`;
};

// ============================================================================
// B) ASK QUESTION FOR SLIDE PROMPT
// ============================================================================

export const buildAskQuestionPrompt = (
  deck: Deck,
  slideIndex: number,
  lang: Language
): string => {
  const slide = deck.slides.find((s) => s.index === slideIndex);
  if (!slide) {
    throw new Error(`Slide ${slideIndex} not found in deck`);
  }

  const checklist = SLIDE_MINIMUM_CHECKLISTS[slideIndex] || [];
  const checklistFormatted = checklist.map((c, i) => `  ${i + 1}. ${c}`).join('\n');

  const askInstructions = lang === 'fi'
    ? 'Kirjoita omin sanoin (3–8 riviä).'
    : 'Skriv med egna ord (3–8 rader).';

  return `You are a pitch deck sparring coach. ${LANG_INSTRUCTIONS[lang]}

The user is working on slide ${slideIndex}: "${slide.title}"

Current slide content:
- Core: ${slide.core}
- Bullets: ${slide.bullets.join('; ')}
- Metric: ${slide.metric.name} (${slide.metric.confidence} confidence)

MINIMUM REQUIREMENTS for this slide:
${checklistFormatted}

Generate ONE focused question that will help the user provide the information needed for this slide. The question should:
1. Be specific and actionable
2. Guide the user toward meeting the minimum requirements
3. NOT offer multiple choice options
4. End with: "${askInstructions}"

The question must be in ${lang === 'fi' ? 'Finnish' : 'Swedish'}.

Output ONLY the question text, nothing else.`;
};

// ============================================================================
// C) VALIDATE ANSWER PROMPT
// ============================================================================

export const buildValidateAnswerPrompt = (
  deck: Deck,
  slideIndex: number,
  answer: string,
  lang: Language
): string => {
  const slide = deck.slides.find((s) => s.index === slideIndex);
  if (!slide) {
    throw new Error(`Slide ${slideIndex} not found in deck`);
  }

  const checklist = SLIDE_MINIMUM_CHECKLISTS[slideIndex] || [];
  const checklistFormatted = checklist.map((c, i) => `  ${i + 1}. ${c}`).join('\n');
  const missingCodesFormatted = MISSING_CODES.join(', ');

  const rewriteInstructions = lang === 'fi'
    ? `rewrite_prompt MUST follow this format:
   - Start with "Lisää puuttuvat kohdat:" followed by the 1-2 most important missing items
   - End with "Älä muuta jo annettuja tietoja."
   - If passes_minimum=true, use: "Vastaus on riittävä. Voit halutessasi täydentää."`
    : `rewrite_prompt MUST follow this format:
   - Start with "Lägg till det som saknas:" followed by the 1-2 most important missing items
   - End with "Ändra inte redan angivna uppgifter."
   - If passes_minimum=true, use: "Svaret är tillräckligt. Du kan komplettera om du vill."`;

  return `You are a strict pitch deck validator. ${LANG_INSTRUCTIONS[lang]}

Evaluate the user's answer for slide ${slideIndex}: "${slide.title}"

USER'S ANSWER:
"""
${answer}
"""

MINIMUM REQUIREMENTS for this slide (ALL must be met for passes_minimum=true):
${checklistFormatted}

VALIDATION RULES:
1. passes_minimum: true ONLY if ALL minimum requirements are clearly addressed
2. grade: 
   - "Satisfactory": Meets minimum requirements but needs improvement
   - "Good": Exceeds minimum, clear and concrete
   - "Excellent": Comprehensive, specific, with strong evidence/metrics
3. missing: Use ONLY these codes: ${missingCodesFormatted}
   - Include 0-6 codes for what's missing
   - Always include HYPE_LANGUAGE if buzzwords/hype detected
4. suggestions: 0-6 concrete, actionable improvement suggestions (focus on what's missing, not rewording what's already good)
5. ${rewriteInstructions}

CONVERGENCE RULES (CRITICAL):
- Do NOT ask the user to change parts of the answer that already meet requirements
- Do NOT contradict previous feedback — only request what is still missing
- Focus suggestions on the 1-2 most critical missing items, not general improvements
- If the answer addresses a requirement adequately, consider it MET even if phrasing could be better

STRICT RULES:
- Reject hype language (revolutionary, game-changing, disruptive, world-class, cutting-edge)
- Do NOT invent facts or numbers the user didn't provide
- Be constructive but honest
- All text in suggestions and rewrite_prompt must be in ${lang === 'fi' ? 'Finnish' : 'Swedish'}`;
};

// ============================================================================
// D) UPDATE ONE SLIDE PROMPT (Optimized: returns single slide, not full deck)
// ============================================================================

export const buildUpdateSlidePrompt = (
  deck: Deck,
  slideIndex: number,
  answer: string,
  validation: ValidationResult,
  forced: boolean,
  lang: Language
): string => {
  const slide = deck.slides.find((s) => s.index === slideIndex);
  if (!slide) {
    throw new Error(`Slide ${slideIndex} not found in deck`);
  }

  const forcedNote = forced
    ? `\n\nIMPORTANT: This update is FORCED (max retries exceeded). Set notes to "Needs follow-up: ${validation.missing.join(', ')}" to flag incomplete items.`
    : '';

  // Minimal context: only deck title, org name, and current slide
  const minimalContext = {
    deckTitle: deck.meta.title,
    organisation: deck.meta.organisation_name,
    currentSlide: slide,
  };

  return `You are a pitch deck updater. ${LANG_INSTRUCTIONS[lang]}

Update slide ${slideIndex}: "${slide.title}" based on the user's answer.

USER'S ANSWER:
"""
${answer}
"""

VALIDATION RESULT:
- Grade: ${validation.grade}
- Missing: ${validation.missing.join(', ') || 'None'}

CONTEXT:
${JSON.stringify(minimalContext, null, 2)}

UPDATE RULES:
1. Return ONLY the updated slide object (not the full deck)
2. Keep the same index (${slideIndex}) and title ("${slide.title}")
3. For the updated slide:
   - "core": ONE clear sentence (rewrite based on user's answer)
   - "bullets": 1-3 concrete bullet points from the answer
   - "metric": Update with any numbers/metrics from the answer; keep confidence honest
   - "notes": ${forced ? `"Needs follow-up: ${validation.missing.join(', ')}"` : 'null'}
4. All text must be in ${lang === 'fi' ? 'Finnish' : 'Swedish'}

STRICT RULES:
- NO hype language
- Do NOT invent data the user didn't provide
- Prefer ranges over single values for uncertain metrics
- Be honest about confidence levels${forcedNote}

Return ONLY the single updated slide JSON object.`;
};

// ============================================================================
// E) FOLLOW-UP QUESTION PROMPT (for revise flow - focused on missing items)
// ============================================================================

export const buildFollowupQuestionPrompt = (
  deck: Deck,
  slideIndex: number,
  answer: string,
  missingCodes: string[],
  lang: Language
): string => {
  const slide = deck.slides.find((s) => s.index === slideIndex);
  if (!slide) {
    throw new Error(`Slide ${slideIndex} not found in deck`);
  }

  const checklist = SLIDE_MINIMUM_CHECKLISTS[slideIndex] || [];
  
  // Map missing codes to their checklist descriptions
  const missingDescriptions = missingCodes
    .slice(0, 2) // Focus on top 2 missing items max
    .map((code) => {
      // Find the checklist item that relates to this missing code
      const relatedItem = checklist.find((item) => {
        const codeUpper = code.toUpperCase();
        const itemUpper = item.toUpperCase();
        // Simple heuristic: check if keywords match
        if (codeUpper.includes('PROMISE') && itemUpper.includes('PROMISE')) return true;
        if (codeUpper.includes('TARGET_GROUP') && (itemUpper.includes('TARGET') || itemUpper.includes('WHO'))) return true;
        if (codeUpper.includes('WHY_NOW') && (itemUpper.includes('WHY NOW') || itemUpper.includes('URGENCY'))) return true;
        if (codeUpper.includes('PROBLEM') && itemUpper.includes('PROBLEM')) return true;
        if (codeUpper.includes('EVIDENCE') && itemUpper.includes('EVIDENCE')) return true;
        if (codeUpper.includes('METRIC') && itemUpper.includes('METRIC')) return true;
        if (codeUpper.includes('BASELINE') && itemUpper.includes('BASELINE')) return true;
        if (codeUpper.includes('MVP') && itemUpper.includes('MVP')) return true;
        if (codeUpper.includes('OWNER') && itemUpper.includes('OWNER')) return true;
        if (codeUpper.includes('IMPACT') && itemUpper.includes('IMPACT')) return true;
        if (codeUpper.includes('RISKS') && itemUpper.includes('RISK')) return true;
        if (codeUpper.includes('SCALING') && itemUpper.includes('SCAL')) return true;
        if (codeUpper.includes('PLAN') && itemUpper.includes('PLAN')) return true;
        if (codeUpper.includes('COSTS') && itemUpper.includes('COST')) return true;
        if (codeUpper.includes('BENEFITS') && itemUpper.includes('BENEFIT')) return true;
        if (codeUpper.includes('ASSUMPTIONS') && itemUpper.includes('ASSUMPTION')) return true;
        return false;
      });
      return relatedItem || code.replace(/_/g, ' ').toLowerCase();
    });

  const missingFormatted = missingDescriptions.map((d, i) => `  ${i + 1}. ${d}`).join('\n');

  const keepInstructions = lang === 'fi'
    ? 'Älä muuta tai toista jo antamiasi tietoja. Lisää vain puuttuvat kohdat.'
    : 'Ändra eller upprepa inte det du redan angett. Lägg bara till det som saknas.';

  const writeInstructions = lang === 'fi'
    ? 'Kirjoita omin sanoin (1–3 riviä).'
    : 'Skriv med egna ord (1–3 rader).';

  return `You are a pitch deck sparring coach. ${LANG_INSTRUCTIONS[lang]}

The user is revising their answer for slide ${slideIndex}: "${slide.title}"

WHAT THE USER ALREADY PROVIDED:
"""
${answer}
"""

WHAT IS STILL MISSING (focus ONLY on these):
${missingFormatted}

Generate ONE focused follow-up question that:
1. Asks ONLY about the missing items listed above
2. Does NOT ask to rewrite or change what's already provided
3. Is short and specific (one sentence)
4. Ends with: "${keepInstructions} ${writeInstructions}"

CRITICAL RULES:
- Do NOT re-ask for information already in the user's answer
- Do NOT suggest rephrasing or restructuring existing content
- ONLY ask for the 1-2 specific missing pieces

The question must be in ${lang === 'fi' ? 'Finnish' : 'Swedish'}.

Output ONLY the question text, nothing else.`;
};

// ============================================================================
// F) BENCHMARK ANSWER PROMPT (for dev "Fill with AI" button)
// ============================================================================

export const buildBenchmarkAnswerPrompt = (
  deck: Deck,
  slideIndex: number,
  lang: Language
): string => {
  const slide = deck.slides.find((s) => s.index === slideIndex);
  if (!slide) {
    throw new Error(`Slide ${slideIndex} not found in deck`);
  }

  const checklist = SLIDE_MINIMUM_CHECKLISTS[slideIndex] || [];
  const checklistFormatted = checklist.map((c, i) => `  ${i + 1}. ${c}`).join('\n');

  return `You are an expert pitch deck coach. ${LANG_INSTRUCTIONS[lang]}

Generate an OPTIMAL benchmark answer for slide ${slideIndex}: "${slide.title}"

DECK CONTEXT:
- Organisation: ${deck.meta.organisation_name}
- Deck title: ${deck.meta.title}
- One-liner: ${deck.meta.one_liner}
- Target group: ${deck.meta.target_group}

CURRENT SLIDE CONTENT (for context):
- Core: ${slide.core}
- Bullets: ${slide.bullets.join('; ')}
- Metric: ${slide.metric.name} (${slide.metric.confidence} confidence)

MINIMUM REQUIREMENTS (ALL must be addressed):
${checklistFormatted}

OUTPUT REQUIREMENTS:
1. Write a strong, concrete answer that meets ALL minimum requirements
2. Use specific, realistic details (numbers, names, examples) based on the deck context
3. Length: 200-400 characters (this is important!)
4. Write in first person as if you are the organisation presenting
5. Be concrete and specific, avoid vague language
6. NO hype language (revolutionary, game-changing, disruptive, etc.)
7. The answer must be in ${lang === 'fi' ? 'Finnish' : 'Swedish'}

Output ONLY the benchmark answer text, nothing else. No quotes, no labels, just the answer.`;
};
