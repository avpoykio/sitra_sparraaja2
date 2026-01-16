# Next Steps (Fixed Budget: 5 man-days)

This document outlines the proposed next steps to take IdeaSparraaja from an internal tool to a **customer-facing**, production-ready product under a **fixed budget of five (5) man-days**.  
Deployment will be done on the **chosen technologies and infrastructure by Adventure Club**.

## Goals

- **Customer-facing marketing landing page** that explains the value, builds trust, and routes users into the sparring flow.
- **Custom domain deployment** with production-grade configuration.
- **AI logic hardening** for reliability, safety, and cost control.
- **UI/UX polish** to improve perceived quality, clarity, and accessibility.
- **GDPR readiness** (consents, disclosures, data handling, and operational practices).

## Assumptions (to keep 5 days feasible)

- **Single environment** (prod) is acceptable; if a staging env is required, it will reduce scope elsewhere.
- Copy (marketing text), brand assets, and legal text (privacy policy, terms) are either provided by the client or approved quickly.
- Adventure Club provides/chooses: hosting (e.g. Vercel), DNS control, analytics stack, and error monitoring tooling.
- No new product features beyond what’s listed (fixed scope).

## Deliverables

### 1) Customer-facing “marketing” landing page

- **New landing page** focused on value proposition, trust, and conversion.
- Sections (suggested):
  - Hero + primary CTA (“Start sparring” / “Try now”)
  - What it is / how it works (3-step)
  - What you get (PDF/Markdown deck, 10-slide structure)
  - Who it’s for (public sector innovators, etc.)
  - Examples (optional; can be anonymous mock content)
  - Privacy/GDPR trust strip (what is stored, what is not, retention)
  - FAQ + contact route
- **Conversion tracking hooks** (events) prepared for chosen analytics.
- **Accessibility**: keyboard navigation, focus states, contrast, reduced motion handling.
- **SEO**: metadata, OpenGraph, structured content, canonical URL, sitemap/robots if desired.

### 2) Custom domain deployment

- Custom domain mapping and TLS. 
- Environment variable validation and production runtime configuration.
- Operational readiness checklist:
  - Health check endpoint verified (`/api/health`)
  - Basic alerting hooks (via provider tooling)
  - Rollback path documented

### 3) AI logic hardening

Reliability and safety improvements (server-side):

- **Strict schema validation** everywhere (already present via Zod; extend coverage to all LLM responses).
- **Retries + timeouts** around OpenAI calls (bounded, with exponential backoff).
- **Cost controls**:
  - Token limits per request
  - Guardrails on “regen loops” (max slide iterations already exists; ensure consistency)
  - Avoid unnecessary model calls (navigation already optimized via cached questions)
- **Defensive prompting**:
  - Prompt injection resistance (treat user input as data, never as instructions)
  - Content constraints (no sensitive personal data, no secrets)
- **Graceful degradation**:
  - Clear error messages and recovery paths
  - “Start new session” paths when session is invalid/legacy

### 3b) PRO‑EU LLM model/provider exploration (e.g. Mistral)

Objective: validate whether a **EU-aligned** LLM option (such as **Mistral**) can meet quality, cost, and compliance needs, and define a migration path if chosen.

- **Candidates to evaluate** (examples; final list depends on Adventure Club’s stack choices):
  - Mistral-hosted models and/or EU-region deployments
  - OpenAI via EU-region hosting options (if applicable in the target infra)
  - Other EU-first providers approved by Adventure Club
- **Evaluation criteria**:
  - **Data residency & sub-processors** (where data is processed/stored; ability to guarantee EU processing)
  - **DPA availability** + security posture (SOC2/ISO etc. where relevant)
  - **Structured outputs / JSON mode** parity (schema adherence is critical in this app)
  - **Latency** and reliability (timeouts, rate limits, SLAs)
  - **Cost** (per request and expected monthly spend)
  - **Quality** on this specific task (deck generation, question quality, validation consistency)
- **POC approach (time-boxed)**:
  - Add a small abstraction in `lib/openai.ts` (or a new `lib/llm/` wrapper) to allow swapping providers via env flag
  - Run a fixed set of prompt fixtures for slides 1–2 and validation (golden inputs)
  - Compare outputs for: schema validity, language quality (fi/sv), and robustness
- **Output**:
  - Recommendation doc + chosen default model/provider
  - Implementation notes for production rollout (including required env vars and vendor/legal steps)

### 4) UI/UX polishing

- Improve clarity and consistency across:
  - Loading states (creating session, navigating, submitting)
  - Error states (inline vs blocking, retry affordances)
  - Microcopy and guidance for “what to write”
  - Mobile layout and sticky navigation behavior
- Visual polish:
  - Spacing, typography hierarchy, component alignment
  - Motion tuning (Framer Motion) with reduced-motion support
- Accessibility:
  - Focus management on slide changes
  - Screen-reader labels on navigation controls

### 5) GDPR consents & requirements

**Goal:** document and implement the minimum set of practices for GDPR-aligned operation.

- **Consent + disclosures**:
  - Clear text near lead capture explaining purpose and storage
  - Consent checkbox(es) if required by the chosen lawful basis
  - Link to privacy policy (provided by client/Adventure Club)
- **Data minimization**:
  - Collect only necessary lead fields; clearly mark optional fields
  - Avoid storing unnecessary personal data in the deck/session payload
- **Retention & deletion**:
  - Define retention period for sessions and leads
  - Provide an operational deletion process (manual is acceptable under 5 days; automated if time allows)
- **Processor/vendor review**:
  - OpenAI + hosting + analytics + Supabase as sub-processors
  - Make sure data processing agreements are in place (owner action)
- **Logging**:
  - Avoid logging personal data and tokens
  - Ensure tokens are not exposed in URLs in analytics referrers (prefer headers/localStorage)

## Proposed Schedule (5 man-days)

### Day 1 — Discovery + plan lock

- Confirm chosen deployment stack with Adventure Club (hosting, DNS, analytics, monitoring).
- Confirm marketing requirements: target audience, tone of voice, CTA, legal links.
- Create implementation checklist and acceptance criteria (below).

### Day 2 — Marketing landing page (MVP)

- Implement customer-facing landing page route and layout.
- Add basic SEO metadata + OpenGraph.
- Add CTA routing into session creation and/or `/start`.

### Day 3 — AI hardening pass

- Add timeouts/retries and consistent error normalization.
- Add safety guardrails around user input and response parsing.
- Tighten cost controls and iteration limits.
- Time-boxed PRO‑EU LLM exploration (Mistral etc.) and decision proposal.

### Day 4 — UI/UX polishing

- Polish sparring UI flows (navigation/submission/loading/errors).
- Accessibility pass (keyboard/focus/screen reader labels; reduced motion).
- Mobile polish and small visual tweaks.

### Day 5 — Custom domain + GDPR packaging + handover

- Deploy to production environment on chosen stack.
- Custom domain configuration (DNS + TLS).
- GDPR checklist + operational docs:
  - What data is stored where
  - How to delete/export
  - Vendor/sub-processor list
- Final QA pass + release notes.

## Acceptance Criteria (definition of done)

- **Marketing landing page** is live on the custom domain and routes users into the product.
- **No obvious UI regressions** on mobile/desktop; core flows work:
  - Create session → navigate slides → answer/validate → reach done state → export.
- **AI calls are robust**:
  - Timeouts and bounded retries
  - Failures produce clear user-visible recovery
  - No infinite loops; max iterations enforced
- **GDPR basics are in place**:
  - Privacy links and purpose text present where data is collected
  - No tokens/PII in logs (reasonable best effort)
  - Retention/deletion policy documented

## Risks & Trade-offs

- **Fixed 5 days** means we must prioritize “minimum viable production readiness”.
- **Legal text availability** (privacy policy/terms) can block GDPR UI completion.
- **Staging + CI/CD + tests** are valuable but may be reduced to keep scope.
- **Analytics/cookies** choice impacts GDPR requirements and implementation time.

## Additional Recommendations (if time permits / follow-up)

- **Rate limiting** on API endpoints to protect OpenAI spend.
- **Monitoring**: error tracking (e.g. Sentry) + performance dashboards.
- **Automated retention**: scheduled deletion of old sessions/leads.
- **E2E tests** for the main sparring flow.
- **Content examples**: curated example deck snippets for the landing page.

