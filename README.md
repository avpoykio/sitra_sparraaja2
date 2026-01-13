# IdeaSparraaja

A guided, slide-by-slide "deck sparring" tool for 10-slide pitch decks. Built with Next.js App Router, Supabase Postgres, and OpenAI GPT-5 (Responses API with Structured Outputs).

## Features

- Linear 1→10 slide flow with validation loop
- LLM-powered skeleton deck generation, question asking, answer validation, and slide updating
- No authentication — session access via token-based links
- Finnish and Swedish language support (`?lang=fi|sv`)

## Getting Started

### 1. Environment Variables

Create a `.env.local` file in the project root:

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
OPENAI_API_KEY=sk-...
```

### 2. Supabase Setup

Run the SQL in `supabase/schema.sql` in your Supabase SQL editor or via CLI:

```bash
# Using Supabase CLI (if linked)
supabase db push
# Or paste contents of supabase/schema.sql into the SQL editor
```

This creates the `public.deck_sessions` table with:
- UUID primary key
- Token hash for session access
- Full deck JSONB storage
- State machine columns (slide_index, slide_iter, phase)
- Auto-updating `updated_at` trigger

### 3. Install Dependencies

```bash
npm install
```

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to start a new sparring session.

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/sessions` | Create new session |
| GET | `/api/sessions/:id` | Get session state |
| POST | `/api/sessions/:id/answer` | Submit answer for current slide |

All endpoints require `x-session-token` header (except POST create, which returns the token).

## Language Support

Add `?lang=fi` or `?lang=sv` to URLs, or send `x-lang` header. Default is Finnish.

## Tech Stack

- Next.js 14+ (App Router)
- TypeScript
- Tailwind CSS
- Supabase (Postgres)
- OpenAI GPT-5 (Responses API)
- Zod (schema validation)
