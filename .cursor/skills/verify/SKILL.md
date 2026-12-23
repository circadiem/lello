---
name: verify
description: >-
  Verify a Lello change end to end before opening or updating a PR: lint,
  typecheck, unit tests, production build, local demo boot, and the tablet
  screenshot walk of Home, Library, Read Then Watch, first run, and trust
  dialogs.
---

# Verify a Lello change

Use this before you call a change done, and before you open or update a pull request. Reading stays the center of the app. Do not add a fourth tab, a streaming API, or a new secret.

Work from the repo root. CI uses Node 22. The screenshot walk needs the installed Chrome.

## 1. Install and static checks

These do not need a Supabase project.

```bash
npm ci
npm run lint
npm run typecheck
npm test
npm run build
```

- `npm run lint` is ESLint 9 with `--max-warnings 0`. `@typescript-eslint/no-explicit-any` is a failure. A disable needs a comment on that line saying why.
- `npm test` is Vitest (`lib/__tests__/*.test.ts`). Domain rules for Tonight, the morning-after line, first run, signed memory URLs, streaks, PIN hashing, and export live there. If you change those rules, change the test in the same PR.
- `npm run build` is what CI runs. Dummy public env vars are optional locally because `lib/supabaseClient.ts` falls back to placeholders. CI sets `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `GOOGLE_BOOKS_API_KEY`, and `GEMINI_API_KEY`.

GitHub Actions runs lint, typecheck, test, and build. It does not run the screenshot walk.

## 2. Boot the app locally

```bash
npm run dev
```

Open `http://127.0.0.1:3000`. Without Supabase keys the landing page still renders; sign-in will not.

For UI work, use the invented demo family. No network writes:

| URL | What you should see |
| --- | --- |
| `/` | Landing, **Welcome Back**, theme radios |
| `/?demo=1` | Home, heading **Tonight**, **Read The Wild Robot**, lifetime reads for Rowan |
| `/?demo=1&first=1` | First run: **Who are we reading with?** |
| `/?demo=1&as=parent` | **Parent's Corner** |

Demo readers are Rowan, Nell, and Grown-ups. Do not put real family names or photos in the repo, fixtures, screenshots, or the PR.

`npm run verify:screens` starts `npm run dev -- --port 3000` or reuses a server already on that port (`playwright.screens.config.ts`).

## 3. Walk the product

Prefer `npm run verify:screens` for the standing walk. Chrome must be installed (`channel: 'chrome'`). The viewport is a tablet: 834×1194. Each case runs in light and dark. Shots land in `screenshots/`, which is gitignored.

```bash
npm run verify:screens
```

The walk asserts:

1. Landing.
2. Home Tonight and the Add sheet (**Type it in a sentence**, **Help me choose**).
3. Library, including Charlotte's Web.
4. A book with **Read Then Watch**, then the quiz (**Start Quiz**).
5. Activity.
6. Parent's Corner theme toggle (`/?demo=1&as=parent`).
7. First run (`/?demo=1&first=1`): child name, join-code screen, book step, **I'll type it**, sample Gruffalo, **We read it tonight**, first Home (`Pip read The Gruffalo. That's one.`).
8. Morning-after line with the clock set to 15 Dec 2026, 10:00 local: `You finished Matilda. The movie can wait.`
9. Memory photo on Activity → Memories. Demo `src` includes `token=`.
10. Delete account data: **Export JSON**, **Export CSV**, typed confirm.
11. Reader menu → Grown-ups → **Forgot PIN?** → **Confirm it's you** and **Send me a reset email**.

If the change is visual or flow-level, also click the path yourself on `/?demo=1`. Check the other tab that reads the same state. A Tonight Read should bump the lifetime count and offer **Undo**. Switching Rowan → Nell should change Tonight and the count.

## 4. Edge cases that bite this app

- Morning-after copy is hidden on the same calendar day as the finish, and from 5:00pm local onward (`EVENING_CUTOFF_HOUR` in `lib/tonight.ts`). A screenshot taken in the evening will not show the line; the Playwright case installs a morning clock.
- A household that already has readers never sees first run. `/?demo=1` is that household. Use `first=1` for onboarding.
- From 5:00pm, finish copy is **Save for another night**.
- Night theme: `html[data-theme="dark"]`, warm brown canvas, cream type. Check light and dark. Auto follows `prefers-color-scheme`.
- Pinch zoom stays allowed. Icon-only controls keep accessible names.
- Memory photos are signed. A raw public storage URL in the `<img src>` is a regression.
- Demo delete and re-auth must not call production Auth.
- `/registry/[userId]` is public and needs a real project plus a wish-list row. The demo walk does not cover it. If you touch registry RPCs or share copy, verify against a Supabase project or say you could not.
- Google Books and Gemini are optional. First-run search may fail soft with **I'll type it**. Do not make the core loop depend on those keys.

## 5. Before the PR

- Re-run lint, typecheck, and test after the last edit.
- Attach the `screenshots/` files that show your change, light and dark when the change is visual.
- Production Auth URLs and migration `08` are launch setup, not a substitute for this walk (`docs/LAUNCH_CHECKLIST.md`).
- Product, layout, and trust bars: `docs/PRODUCT.md`, `docs/DESIGN.md`, `docs/SECURITY.md`. The older candid notes are `docs/PRODUCT_REVIEW.md`.
