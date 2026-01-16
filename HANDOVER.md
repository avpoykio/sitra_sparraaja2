# IdeaSparraaja — Developer Handover Guide

This document provides a comprehensive overview of the IdeaSparraaja codebase for developers taking over or contributing to the project.

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Architecture](#architecture)
3. [Tech Stack](#tech-stack)
4. [Directory Structure](#directory-structure)
5. [Core Concepts](#core-concepts)
6. [Data Models](#data-models)
7. [API Endpoints](#api-endpoints)
8. [Frontend Components](#frontend-components)
9. [LLM Integration](#llm-integration)
10. [Database Schema](#database-schema)
11. [Authentication & Sessions](#authentication--sessions)
12. [Localization](#localization)
13. [Performance Optimizations](#performance-optimizations)
14. [Development Workflow](#development-workflow)
15. [Deployment](#deployment)
16. [Known Limitations](#known-limitations)
17. [Future Enhancements](#future-enhancements)

---

## Project Overview

**IdeaSparraaja** ("Idea Sparrer" in Finnish) is an AI-powered tool that helps users create structured 10-slide pitch decks through an interactive Q&A process. It was built for [Sitra](https://www.sitra.fi/) (Finnish Innovation Fund) to help innovators clarify their ideas.

### Core User Flow

1. **User enters an idea** — Organisation name, raw idea text, optional context
2. **AI generates skeleton deck** — 10 slides with structured content
3. **Guided sparring session** — User answers questions for each slide
4. **AI validates answers** — Checks against slide-specific quality criteria
5. **Iterative refinement** — User revises until quality thresholds met
6. **Export** — Download completed deck as PDF or Markdown

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        FRONTEND (Next.js)                       │
├─────────────────────────────────────────────────────────────────┤
│  Landing Page (/)           │  Session UI (/s/[sessionId])      │
│  - Scroll-morph hero        │  - Slide navigation               │
│  - Session creation form    │  - Q&A form                       │
│                             │  - AI feedback panel              │
│                             │  - Done view + exports            │
└─────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────┐
│                     API ROUTES (Next.js App Router)             │
├─────────────────────────────────────────────────────────────────┤
│  POST /api/sessions          - Create new session               │
│  GET  /api/sessions/:id      - Get session state                │
│  POST /api/sessions/:id/navigate    - Change current slide      │
│  POST /api/sessions/:id/answer      - Submit & validate answer  │
│  POST /api/sessions/:id/benchmark-answer - AI-generated answer  │
│  POST /api/sessions/:id/lead        - Capture lead info         │
│  GET  /api/sessions/:id/pdf         - Download PDF              │
│  GET  /api/sessions/:id/markdown    - Download Markdown         │
└─────────────────────────────────────────────────────────────────┘
                    │                           │
                    ▼                           ▼
┌────────────────────────┐       ┌────────────────────────────────┐
│      SUPABASE          │       │          OPENAI API            │
│   (PostgreSQL)         │       │    (GPT-5 Responses API)       │
├────────────────────────┤       ├────────────────────────────────┤
│  deck_sessions table   │       │  - Skeleton deck generation    │
│  - Session state       │       │  - Question generation         │
│  - Full deck JSON      │       │  - Answer validation           │
│  - Cached questions    │       │  - Slide content updates       │
│  - Lead info           │       │  - Structured outputs (JSON)   │
└────────────────────────┘       └────────────────────────────────┘
```

### Key Architectural Decisions

1. **Stateless API** — All state stored in database, frontend fetches on mount
2. **Token-based sessions** — No user auth, sessions accessed via token in URL/header
3. **Pre-cached questions** — All 10 questions generated at session creation
4. **Optimistic UI** — Immediate feedback, sync with server in background
5. **Structured outputs** — OpenAI returns validated JSON matching Zod schemas

---

## Tech Stack

| Category | Technology | Purpose |
|----------|------------|---------|
| **Framework** | Next.js 14+ (App Router) | Full-stack React framework |
| **Language** | TypeScript 5.5 | Type safety |
| **Styling** | Tailwind CSS 3.4 | Utility-first CSS |
| **Animation** | Framer Motion 12 | UI animations |
| **Database** | Supabase (PostgreSQL) | Data persistence |
| **AI/LLM** | OpenAI GPT-5 | Content generation & validation |
| **Validation** | Zod 3.23 | Runtime schema validation |
| **PDF** | @react-pdf/renderer 4.3 | PDF generation |

### Key Dependencies

```json
{
  "@react-pdf/renderer": "PDF generation",
  "@supabase/supabase-js": "Database client",
  "framer-motion": "Animations",
  "next": "Framework",
  "openai": "OpenAI SDK",
  "zod": "Schema validation"
}
```

---

## Directory Structure

```
sitra_sparraaja/
├── app/                          # Next.js App Router
│   ├── api/                      # API routes
│   │   ├── health/route.ts       # Health check endpoint
│   │   └── sessions/             # Session API
│   │       ├── route.ts          # POST: Create session
│   │       └── [id]/             # Dynamic session routes
│   │           ├── route.ts      # GET: Fetch session
│   │           ├── answer/       # POST: Submit answer
│   │           ├── benchmark-answer/ # POST: AI answer
│   │           ├── lead/         # POST: Lead capture
│   │           ├── markdown/     # GET: Markdown export
│   │           ├── navigate/     # POST: Slide navigation
│   │           ├── pdf/          # GET: PDF export
│   │           └── question-stream/ # Streaming (unused)
│   ├── s/[sessionId]/            # Session UI
│   │   ├── page.tsx              # Server component (entry)
│   │   ├── SessionSparringClient.tsx # Main client component
│   │   ├── types.ts              # TypeScript types
│   │   └── components/           # UI components
│   │       ├── AISidebarPanel.tsx
│   │       ├── CurrentSlidePreview.tsx
│   │       ├── DeckSlideshow.tsx
│   │       ├── DoneView.tsx
│   │       ├── LeadCaptureForm.tsx
│   │       ├── LoadingSpinner.tsx
│   │       ├── ProcessInfoPanel.tsx
│   │       ├── QuestionAnswerForm.tsx
│   │       ├── SectionNavigation.tsx
│   │       ├── SlideNavigation.tsx
│   │       └── ValidationPanel.tsx
│   ├── start/page.tsx            # Redirect to landing
│   ├── page.tsx                  # Landing page
│   ├── layout.tsx                # Root layout
│   └── globals.css               # Global styles
├── components/                   # Shared components
│   ├── landing/
│   │   └── CreateSessionForm.tsx
│   └── ui/
│       ├── GeneratingOverlay.tsx
│       └── scroll-morph-hero.tsx
├── lib/                          # Core logic
│   ├── constants.ts              # Slide titles, checklists, UI texts
│   ├── schemas.ts                # Zod schemas & JSON schemas
│   ├── openai.ts                 # OpenAI API functions
│   ├── prompts.ts                # LLM prompt templates
│   ├── sessionLogic.ts           # Token generation, state helpers
│   ├── supabase.ts               # Database client & queries
│   ├── hooks/
│   │   └── useCreateSession.ts   # Landing page form hook
│   ├── markdown/
│   │   └── deckMarkdown.ts       # Markdown generation
│   └── pdf/
│       └── deckPdf.tsx           # PDF generation
├── supabase/                     # Database
│   ├── schema.sql                # Main schema
│   └── migrations/               # Migration files
├── public/                       # Static assets
│   └── sitra-logo.svg
└── [config files]                # next.config.js, tailwind.config.js, etc.
```

---

## Core Concepts

### Session Lifecycle

```
[CREATE] → [GUIDED] → [DONE]
             ↓ ↑
         (iterate on slides)
```

1. **CREATE** — User submits idea, AI generates skeleton deck, session stored
2. **GUIDED** — User navigates slides, answers questions, AI validates
3. **DONE** — All slides completed, deck ready for export

### Slide State Machine

Each slide has its own state:

```typescript
type SlideState = {
  completed: boolean;    // Has this slide passed validation?
  iter: number;          // How many attempts on this slide?
  last_validation: ValidationResult | null;
};
```

### Validation Grades

- **Satisfactory** — Meets minimum requirements, can proceed
- **Good** — Above minimum, well-structured
- **Excellent** — Comprehensive, publication-ready

### Navigation

Users can navigate to any slide at any time (non-linear). The app tracks:
- Current slide index
- Per-slide completion status
- Per-slide iteration count

---

## Data Models

### Deck Schema (Zod)

```typescript
const DeckSchema = z.object({
  meta: z.object({
    title: z.string(),
    one_liner: z.string(),
    target_group: z.string(),
    organisation_name: z.string(),
    context_notes: z.string().nullable(),
  }),
  slides: z.array(SlideSchema).length(10),
  gate_tag: z.enum(['Gate 0', 'Gate 1', 'Gate 2']),
  validation_questions: z.array(z.string()).min(3).max(6),
});
```

### Slide Schema

```typescript
const SlideSchema = z.object({
  index: z.number().int().min(1).max(10),
  title: z.string(),
  core: z.string(),        // ONE sentence summary
  bullets: z.array(z.string()).min(1).max(3),
  metric: MetricSchema,
  notes: z.string().nullable(),
});
```

### Validation Result Schema

```typescript
const ValidationResultSchema = z.object({
  passes_minimum: z.boolean(),
  grade: z.enum(['Satisfactory', 'Good', 'Excellent']),
  missing: z.array(MissingCodeEnum).max(6),
  suggestions: z.array(z.string()).max(6),
  rewrite_prompt: z.string(),
});
```

### Missing Codes

Standardized codes for what's missing in a slide:

```typescript
const MISSING_CODES = [
  'TARGET_GROUP_MISSING',
  'PROMISE_MISSING',
  'WHY_NOW_MISSING',
  'PROBLEM_NOT_CONCRETE',
  'EVIDENCE_MISSING',
  'METRIC_MISSING',
  // ... etc.
] as const;
```

---

## API Endpoints

### POST `/api/sessions`

Create a new sparring session.

**Request:**
```json
{
  "organisation_name": "Acme Corp",
  "idea_raw": "An AI tool that helps...",
  "optional_context": "For public sector..."
}
```

**Response:**
```json
{
  "session_id": "uuid",
  "token": "hex-string",
  "slide_index": 1,
  "current_slide": { ... },
  "question": "First question...",
  "deck_preview": { ... }
}
```

### GET `/api/sessions/:id`

Fetch current session state.

**Headers:** `x-session-token: <token>`

### POST `/api/sessions/:id/navigate`

Navigate to a specific slide.

**Request:**
```json
{
  "target_slide_index": 3
}
```

### POST `/api/sessions/:id/answer`

Submit an answer for the current slide.

**Request:**
```json
{
  "answer": "User's answer text...",
  "slide_index": 2
}
```

**Response:**
```json
{
  "status": "revise" | "advanced" | "done",
  "validation": { ... },
  "question": "Follow-up or next question...",
  "current_slide": { ... }
}
```

---

## Frontend Components

### SessionSparringClient

Main client component (`app/s/[sessionId]/SessionSparringClient.tsx`):

- Manages session state
- Handles navigation, answer submission
- Persists drafts to localStorage
- Renders loading/error/guided/done states

### Key UI Components

| Component | Purpose |
|-----------|---------|
| `SlideNavigation` | Horizontal slide picker (1-10) |
| `QuestionAnswerForm` | Question display + textarea + submit |
| `AISidebarPanel` | Validation feedback, checklist, tips |
| `ValidationPanel` | Grade display, missing items |
| `DoneView` | Slideshow preview + export buttons |
| `LeadCaptureForm` | Contact info form before PDF download |
| `GeneratingOverlay` | Loading animation during session creation |

---

## LLM Integration

### OpenAI Functions (`lib/openai.ts`)

1. **`createSkeletonDeck()`** — Generate initial 10-slide deck from idea
2. **`askQuestionForSlide()`** — Generate question for a specific slide
3. **`validateAnswer()`** — Validate user answer against checklist
4. **`updateSlideContent()`** — Update slide content based on answer
5. **`generateBenchmarkAnswer()`** — Generate ideal answer for testing

### Structured Outputs

All LLM responses use OpenAI's Structured Outputs with JSON schemas:

```typescript
const response = await openai.responses.create({
  model: 'gpt-5',
  input: [{ role: 'user', content: prompt }],
  text: {
    format: {
      type: 'json_schema',
      name: 'deck',
      schema: DeckJsonSchema,
      strict: true,
    },
  },
});
```

### Prompts (`lib/prompts.ts`)

Contains all LLM prompt templates:

- `SYSTEM_PROMPT` — Base personality/instructions
- `SKELETON_DECK_PROMPT` — Deck generation
- `SLIDE_QUESTION_PROMPT` — Per-slide question generation
- `VALIDATION_PROMPT` — Answer validation
- `UPDATE_SLIDE_PROMPT` — Content updating

---

## Database Schema

### Table: `deck_sessions`

```sql
CREATE TABLE deck_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  
  -- Session access
  access_token_hash text NOT NULL,
  
  -- Initial inputs
  organisation_name text NOT NULL,
  idea_raw text NOT NULL,
  optional_context text,
  
  -- Full deck JSON
  deck jsonb NOT NULL,
  
  -- Pre-generated questions cache
  questions jsonb NOT NULL DEFAULT '{}'::jsonb,
  
  -- Per-slide state (completion, iteration, validation)
  slide_states jsonb NOT NULL DEFAULT '{}'::jsonb,
  
  -- Current position state machine
  slide_index int NOT NULL DEFAULT 1,
  slide_iter int NOT NULL DEFAULT 0,
  max_slide_iter int NOT NULL DEFAULT 4,
  phase text NOT NULL DEFAULT 'guided',
  
  -- Current question/validation
  last_question text NOT NULL,
  last_validation jsonb
);
```

### Key JSONB Fields

- **`deck`** — Full Deck object (meta + 10 slides)
- **`questions`** — Map of slide index → question string
- **`slide_states`** — Map of slide index → SlideState object

---

## Authentication & Sessions

### Token-Based Access

- **No user authentication** — Sessions are anonymous
- **Random token** — 32-byte hex string generated on session creation
- **Token hash stored** — SHA-256 hash stored in database
- **Client stores token** — In localStorage and URL

### Token Flow

1. Session created → Token returned to client
2. Client stores token in localStorage
3. All API requests include `x-session-token` header
4. Server hashes token and looks up session

```typescript
// Token generation
const token = randomBytes(32).toString('hex');
const tokenHash = createHash('sha256').update(token).digest('hex');
```

---

## Localization

### Supported Languages

- **Finnish (fi)** — Default
- **Swedish (sv)** — Via `?lang=sv` or `x-lang` header

### UI Texts (`lib/constants.ts`)

```typescript
const UI_TEXTS = {
  fi: {
    submit: 'Lähetä',
    loading: 'Ladataan...',
    // ... all UI strings
  },
  sv: {
    submit: 'Skicka',
    loading: 'Laddar...',
    // ... all UI strings
  },
};
```

### Language Embedding

Language is embedded in `deck.meta.context_notes` as `LANG=fi` or `LANG=sv` for persistence across API calls.

---

## Performance Optimizations

### Pre-Generated Questions

**Problem:** Navigating between slides was slow (1.5-2.8s) due to LLM calls.

**Solution:** Generate all 10 questions in parallel during session creation:

```typescript
const questionPromises = Array.from({ length: 10 }, (_, i) =>
  askQuestionForSlide(validatedDeck, i + 1, lang)
);
const allQuestions = await Promise.all(questionPromises);
```

**Result:** Navigation now takes ~50-200ms (95% faster).

### Optimistic UI

Frontend immediately updates UI state, then syncs with server:

```typescript
// 1. Immediate update
setSession(prev => ({
  ...prev,
  slide_index: newIndex,
}));

// 2. Server sync
const response = await fetch('/api/navigate', ...);
```

### Local Storage Caching

- Draft answers persisted per-slide
- Validation results cached per-slide
- Survives browser refresh/navigation

---

## Development Workflow

### Local Development

```bash
# Install dependencies
npm install

# Run dev server
npm run dev

# Type checking
npm run lint
```

### Environment Variables

```env
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...
OPENAI_API_KEY=sk-...
```

### Testing

Currently manual testing. Recommended additions:
- Unit tests for schemas and helpers
- Integration tests for API endpoints
- E2E tests for critical user flows

---

## Deployment

### Vercel (Recommended)

1. Connect GitHub repository
2. Add environment variables
3. Deploy

### Environment Variables (Production)

Same as development:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `OPENAI_API_KEY`

### Database Migrations

For existing installations, run migrations:

```bash
# Via Supabase Dashboard
# Paste contents of supabase/migrations/*.sql
```

---

## Known Limitations

1. **No user authentication** — Anyone with the token can access the session
2. **Token in URL** — Could be logged/shared unintentionally
3. **No rate limiting** — OpenAI costs could spike with abuse
4. **Single language per session** — Can't switch language mid-session
5. **No session expiry** — Old sessions persist indefinitely
6. **PDF generation server-side only** — No client-side PDF preview

---

## Future Enhancements

### Suggested Improvements

1. **Progressive question loading** — Generate first question immediately, rest in background
2. **Question regeneration** — Allow users to request different questions
3. **Edge caching** — Cache at Vercel/Redis for global performance
4. **Session expiry** — Auto-delete old sessions
5. **Rate limiting** — Protect against abuse
6. **Analytics** — Track navigation patterns, completion rates
7. **Email notifications** — Send deck when complete
8. **Collaboration** — Share sessions with team members
9. **Version history** — Track deck changes over time
10. **English support** — Add English localization

### Technical Debt

1. Add comprehensive test coverage
2. Add error monitoring (Sentry)
3. Add performance monitoring
4. Improve TypeScript strictness
5. Add API documentation (OpenAPI/Swagger)

---

## Contact & Support

For questions about this codebase, contact the development team or refer to:

- [README.md](./README.md) — Quick start guide
- [PERFORMANCE_OPTIMIZATION.md](./PERFORMANCE_OPTIMIZATION.md) — Performance details
- [DEPLOYMENT_STEPS.md](./DEPLOYMENT_STEPS.md) — Deployment guide

---

*Last updated: January 2026*
