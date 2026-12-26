# Agents working on Lello

Reading stays the center of the app. Do not add a fourth tab, a streaming API, or a new secret.

Before you call a change done:

1. `npm run lint` — ESLint is clean, including `@typescript-eslint/no-explicit-any`. Fix the type. A disable needs a comment on that line saying why.
2. `npm run typecheck`
3. `npm test`
4. `npm run verify:screens` — Playwright walks landing, Home (Tonight and the Add sheet), Library, a book with an adaptation, the quiz, Activity, and the theme toggle, then a first-run (`/?demo=1&first=1`) through the name, join code, book, type-it, and first Home screens, the kid finish beat after a chapter book, the morning-after line, the re-auth dialog, the delete/export dialog, and a memory photo, in light and dark, on a tablet viewport. It uses `/?demo=1` and does not need a Supabase project. Chrome has to be installed (`channel: 'chrome'`). Shots land in `screenshots/`, which is gitignored. Attach the ones that show your change to the PR. The morning-after line ("You finished X. The movie can wait.") is shown only before 5:00pm local, and only when the finish was on an earlier calendar day. A household that already has readers never sees the first run. After Finish, the child sees a full-screen beat with the cover, one sentence, and "I heard it" or "I read it." The parent-guided quiz stays behind "Ask a question."

`npm run build` is what CI runs as well, with dummy public env vars. CI does not run the screenshot walk.

Use invented readers in fixtures, tests, and screenshots. Do not put real family names or photos in the repo or the PR.
