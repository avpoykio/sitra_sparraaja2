# IdeaSparraaja

An AI-powered pitch deck sparring tool that guides users through creating a structured 10-slide pitch deck via interactive Q&A. Built for [Sitra](https://www.sitra.fi/) to help innovators clarify their ideas and prepare compelling pitch decks.

![Next.js](https://img.shields.io/badge/Next.js-14+-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.5-blue?logo=typescript)
![Supabase](https://img.shields.io/badge/Supabase-Postgres-green?logo=supabase)
![OpenAI](https://img.shields.io/badge/OpenAI-GPT--5-412991?logo=openai)

## Overview

IdeaSparraaja ("Idea Sparrer") is a guided deck-building tool that:

1. **Generates a skeleton deck** from a raw idea description
2. **Asks targeted questions** for each of the 10 slides
3. **Validates user answers** against slide-specific checklists
4. **Iteratively refines** the deck until quality thresholds are met
5. **Exports the final deck** as PDF or Markdown

The app uses OpenAI's GPT-5 with Structured Outputs to ensure consistent, schema-validated responses.

## Features

- 🚀 **Non-linear slide navigation** — Jump to any slide instantly
- ⚡ **Pre-cached questions** — All 10 slide questions generated upfront (~50-200ms navigation)
- 🎯 **LLM-powered validation** — Each slide graded against specific quality criteria
- 🌍 **Multi-language support** — Finnish (default) and Swedish (`?lang=sv`)
- 📄 **PDF & Markdown export** — Download completed decks in multiple formats
- 🔐 **Token-based sessions** — No user authentication required
- 📱 **Responsive design** — Works on desktop and mobile
- ✨ **Optimistic UI** — Instant feedback with smooth animations

## Tech Stack

| Layer | Technology |
|-------|------------|
| **Framework** | Next.js 14+ (App Router) |
| **Language** | TypeScript |
| **Styling** | Tailwind CSS |
| **Animation** | Framer Motion |
| **Database** | Supabase (PostgreSQL) |
| **AI/LLM** | OpenAI GPT-5 (Responses API) |
| **Validation** | Zod |
| **PDF Generation** | @react-pdf/renderer |

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Supabase project
- OpenAI API key

### 1. Clone & Install

```bash
git clone <repository-url>
cd sitra_sparraaja
npm install
```

### 2. Environment Setup

Create `.env.local` from the example:

```bash
cp env.example .env.local
```

Fill in your values:

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
OPENAI_API_KEY=sk-...
```

### 3. Database Setup

Run the schema in your Supabase SQL editor:

```bash
# Via Supabase Dashboard: paste contents of supabase/schema.sql
# Or via CLI (if linked):
supabase db push
```

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to start a new sparring session.

## Project Structure

```
├── app/
│   ├── api/
│   │   └── sessions/           # REST API endpoints
│   │       ├── route.ts        # POST: Create session
│   │       └── [id]/
│   │           ├── route.ts    # GET: Fetch session
│   │           ├── navigate/   # POST: Navigate to slide
│   │           ├── answer/     # POST: Submit answer
│   │           ├── pdf/        # GET: Download PDF
│   │           └── markdown/   # GET: Download Markdown
│   ├── s/[sessionId]/          # Session sparring UI
│   │   ├── page.tsx            # Server component
│   │   ├── SessionSparringClient.tsx  # Main client component
│   │   └── components/         # UI components
│   ├── page.tsx                # Landing page
│   └── globals.css             # Global styles
├── lib/
│   ├── constants.ts            # Slide titles, checklists, UI texts
│   ├── schemas.ts              # Zod schemas & JSON schemas
│   ├── openai.ts               # OpenAI API integration
│   ├── prompts.ts              # LLM prompt templates
│   ├── sessionLogic.ts         # Token handling, state helpers
│   ├── supabase.ts             # Database client
│   └── pdf/                    # PDF generation
├── components/
│   ├── landing/                # Landing page components
│   └── ui/                     # Shared UI components
└── supabase/
    ├── schema.sql              # Database schema
    └── migrations/             # Migration files
```

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/sessions` | Create new session |
| `GET` | `/api/sessions/:id` | Get session state |
| `POST` | `/api/sessions/:id/navigate` | Navigate to slide |
| `POST` | `/api/sessions/:id/answer` | Submit answer |
| `POST` | `/api/sessions/:id/benchmark-answer` | Generate AI answer |
| `GET` | `/api/sessions/:id/pdf` | Download PDF |
| `GET` | `/api/sessions/:id/markdown` | Download Markdown |
| `POST` | `/api/sessions/:id/lead` | Capture lead info |

All endpoints (except POST create) require `x-session-token` header.

## The 10-Slide Deck Structure

| # | Slide Title | Key Requirements |
|---|-------------|------------------|
| 1 | Idea at the Core | Target group, value proposition, urgency |
| 2 | Problem & Current State | Pain examples, who suffers, evidence |
| 3 | Process (Baseline) | Process step, before state, baseline metric |
| 4 | Change: What Actually Changes | Behavior change, what reduces, owner |
| 5 | Solution as a Concept | Deliverable, user flow, MVP |
| 6 | Impact Chain | Output → Outcome → Impact, metrics |
| 7 | Rough Numbers | Benefits, costs, assumptions |
| 8 | Implementation Plan | 0-30 day plan, 30-90 day plan, roles |
| 9 | Scaling & Reuse | Scaling logic, reusable components |
| 10 | Risks, Open Questions & Ask | 3 risks, validation needs, clear ask |

## Performance

- **Session creation:** ~10-15 seconds (one-time)
- **Slide navigation:** ~50-200ms (instant feel)
- **Answer validation:** ~2-4 seconds

See [PERFORMANCE_OPTIMIZATION.md](./PERFORMANCE_OPTIMIZATION.md) for technical details.

## Deployment

See [DEPLOYMENT_STEPS.md](./DEPLOYMENT_STEPS.md) for production deployment guide.

### Quick Deploy to Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new)

1. Connect your repository
2. Add environment variables
3. Deploy

## Documentation

- [HANDOVER.md](./HANDOVER.md) — Comprehensive developer handover guide
- [NEXT_STEPS.md](./NEXT_STEPS.md) — Proposed next steps (5 man-day fixed budget plan)
- [PERFORMANCE_OPTIMIZATION.md](./PERFORMANCE_OPTIMIZATION.md) — Performance optimization details
- [DEPLOYMENT_STEPS.md](./DEPLOYMENT_STEPS.md) — Deployment instructions
- [CHANGES_SUMMARY.md](./CHANGES_SUMMARY.md) — Recent changes summary

## License

Proprietary — Sitra

---

Built with ❤️ for Sitra
