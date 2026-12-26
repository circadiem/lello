# Lello

A mobile-first PWA family reading tracker for logging picture books and chapter books, organizing a home library, celebrating reading streaks, and sharing wish lists with family and friends.

## Features

- **Home Library & Borrowing**: Track owned books, borrowed library books (with due-date reminders), custom shelves, star ratings, memos, and gifting occasions.
- **Fast Book Entry**: Search via Google Books or scan ISBN barcodes directly from the camera.
- **Reading Log & Chapter Books**: Log quick picture-book reads, track multi-day chapter books from start to finish, and record who read to whom (`Read to`, `Together`, or `Solo`).
- **Reading Memories**: Attach a photo and memorable quote to any read and browse them in the Activity feed.
- **Read Then Watch (Adaptations & Kid Quizzes)**: Track film, TV, and animated short adaptations for any book with a bundled 43-title curated starter catalog (no extra API keys), filter the library by books with adaptations, and run encouraging, parent-guided story quizzes after finishing a book or watching an adaptation.
- **Goals, Streaks & Milestones**: Per-reader daily and weekly reading goals, current/longest streaks, milestone badges, weekly chart, and a Year in Books recap.
- **Multi-Reader & Second-Parent Households**: Switch between child profiles and a PIN-protected Parent's Corner, and invite a second parent to co-manage the same household via a 6-character invite code.
- **Public Wish-List Registry**: Share a `/registry/[userId]` link where family and friends can filter by occasion and claim gift books.
- **Optional AI Helpers**: Natural-language **Magic Log** and **Discover** book recommendations powered by Gemini.

## Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack), React 19, TypeScript 5 (`strict: true`)
- **Styling**: Tailwind CSS 4, `lucide-react`
- **Backend & Auth**: Supabase (Postgres, Auth, Storage, Row-Level Security)
- **Scanning & AI**: `@zxing/browser` + `@zxing/library`, `@google/generative-ai`
- **Tooling**: ESLint 9 (flat config), Vitest

## Project Structure

```text
app/
  page.tsx                    # Main signed-in app shell and data mutations
  registry/[userId]/page.tsx  # Public gift-registry page
  api/
    search/route.ts           # Google Books search + ISBN detection
    magic-log/route.ts        # Natural-language reading log via Gemini
    recommend/route.ts        # AI librarian recommendations via Gemini
    bridge/reading/route.ts   # Assistant Bridge: household reading snapshot
    bridge/books/route.ts     # Assistant Bridge: idempotent library log
components/                   # Modals, cards, and tab views (Home, Library, History, ParentDashboard)
hooks/                        # Derived stats, streaks, charts, and grouped history
lib/                          # Domain types, pure helpers, Supabase clients, PIN helpers
public/                       # PWA manifest, app icon, and illustrated reader avatars
supabase/migrations/          # Ordered SQL migrations for Supabase
```

## Local Setup

### 1. Install dependencies

```bash
npm ci
```

### 2. Create a Supabase project and run migrations

Create a new project in [Supabase](https://supabase.com), then open **SQL Editor → New query** and run the migrations in `supabase/migrations/` **in order**:

1. `01_foundation.sql`
2. `02_chapter_books.sql`
3. `04_occasions.sql` *(Note: `03` is intentionally absent — `04_occasions.sql` is standalone-safe and includes the `isbn` column.)*
4. `05_memories_readmode_duedates.sql`
5. `06_households.sql`
6. `07_read_then_watch.sql`
7. `08_private_memories.sql` *(after the signed-URL build is live; see `docs/LAUNCH_CHECKLIST.md`)*
8. `09_assistant_bridge.sql`

All migrations are idempotent and safe to re-run.

### 3. Configure environment variables

Copy `.env.example` to `.env.local` and fill in your values:

```bash
cp .env.example .env.local
```

| Variable | Required | Used by |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Core app, auth, library, reading logs, registry |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Core app, auth, library, reading logs, registry |
| `GOOGLE_BOOKS_API_KEY` | Optional | Book search & ISBN barcode lookup (`/api/search`; falls back to legacy `NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY`) |
| `GEMINI_API_KEY` | Optional | AI **Magic Log** (`/api/magic-log`) and **Discover** (`/api/recommend`) |
| `NEXT_PUBLIC_AMAZON_AFFILIATE_TAG` | Optional | Appends an Amazon Associates tag to `/registry/[userId]` links |

The core reading tracker works with only the two Supabase variables configured.

### 4. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to sign up and walk through the onboarding flow.

## Scripts

```bash
npm run dev              # Start Next.js dev server
npm run build            # Production build
npm run start            # Serve production build
npm run typecheck        # TypeScript check (tsc --noEmit)
npm run lint             # ESLint 9 (fails on warnings)
npm test                 # Vitest unit tests
npm run verify:screens   # Tablet screenshots, light and dark, demo data
```

## Checking your changes

`npm run lint`, `npm run typecheck`, and `npm test` do not need a Supabase project. GitHub Actions runs those plus `npm run build` on every pull request and on pushes to `main`, with dummy public env vars.

`npm run verify:screens` starts the dev server (or reuses one already on port 3000) and walks the landing page, Home (the Tonight list and the Add sheet), Library, a book that has an adaptation, the quiz, Activity, and the Parent's Corner theme toggle. Further passes screenshot a first run (`/?demo=1&first=1`: the child's name, the join-code screen, the book step, typing a title, and the first Home), the kid finish beat after a chapter book, the morning-after line, a memory photo (signed in demo to a local illustration), the delete/export dialog, and the password re-auth dialog, in light and dark. The morning-after line appears on Home before 5:00pm local when a book with an unwatched movie was finished on an earlier calendar day. After Finish, the child sees a full-screen beat with "I heard it" or "I read it," and the quiz stays behind "Ask a question." It uses `/?demo=1` (Rowan, Nell, Grown-ups), so no Supabase keys are required. The browser is the installed Chrome. Screenshots are written to `screenshots/`, which is gitignored. Attach the shots that show your change to the pull request.

See `AGENTS.md` for the same checklist.

## Deploying

Lello deploys cleanly to [Vercel](https://vercel.com):

1. Import the repository into Vercel.
2. Add the environment variables from `.env.example` in Project Settings.
3. Ensure your Supabase migrations have been applied to the target Supabase project. Run `08_private_memories.sql` only after production is serving signed photo URLs. See `docs/LAUNCH_CHECKLIST.md` for the Site URL, the redirect allow list, and a production reset-email test.

## Privacy & Security Notes

- **Household-scoped RLS**: Application tables (`profiles`, `library`, `reading_logs`, `adaptations`, `quizzes`, `quiz_attempts`, and household membership) are protected by Supabase Row-Level Security so each household only accesses its own records.
- **Public registry RPCs**: Anonymous visitors cannot query tables directly; `/registry/[userId]` calls `SECURITY DEFINER` RPCs (`get_registry`, `claim_gift`) that expose only unpurchased wish-list items and reader display names.
- **Parent PIN**: The parent-mode PIN is a convenience gate stored as a salted SHA-256 hash in `localStorage` on the local device; actual account protection comes from Supabase Auth and RLS.
- **Memory photos bucket**: Migration `08_private_memories.sql` makes the `memories` bucket private. The app paints photos with short-lived signed URLs.
- **Assistant Bridge**: Parent's Corner can mint a hashed, revocable household token. `GET /api/bridge/reading` and `POST /api/bridge/books` accept that bearer token and stay scoped to the household. See `docs/ASSISTANT_BRIDGE.md`.

## License

MIT License — see [`LICENSE`](./LICENSE).
