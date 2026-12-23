# Security

Lello holds a household's children, reading history, and photos. The threat model is ordinary and sharp: another family, an anonymous visitor, a leaked photo URL, a child on a shared iPad, a secret that landed in the client bundle. Account protection is Supabase Auth plus Row-Level Security. Everything else is a convenience or a public gift list.

`docs/LAUNCH_CHECKLIST.md` covers production Auth URLs and when to run migration `08`. `README.md` still describes the pre-`08` public memories bucket; treat this page and the migration as current.

## Sensitive vs public

**Sensitive (household only):** reader first names, avatars, library rows, memos, ratings, due dates, reading logs, notes, quotes, memory photos, adaptations, quizzes, quiz attempts, goals, household membership, invite codes, account email and password.

**Public by design:** `/registry/[userId]` via `get_registry` — unpurchased wish-list titles, authors, covers, ISBNs, occasions, and the household's reader first names. `claim_gift` lets a visitor mark one wish-list row purchased. Anonymous clients cannot query app tables directly. Share copy already says the link shows wish-list books and first names.

**Public client config:** `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. RLS is the lock on the anon key. `NEXT_PUBLIC_AMAZON_AFFILIATE_TAG` is optional and public.

**Server-only:** `GOOGLE_BOOKS_API_KEY` and `GEMINI_API_KEY`. Keep those names free of a `NEXT_PUBLIC_` prefix. `/api/assistant` returns only `{ enabled }`. CI's dummy Gemini value does not count as configured.

## Boundaries

- **Auth.** Email/password, magic link, and reset. Session lives in the Supabase client. API routes that touch household data (`/api/magic-log`, `/api/recommend`) take the user from the verified JWT (`lib/authedClient.ts`), never from a body `userId`.
- **RLS.** After migration `06`, library, logs, adaptations, quizzes, and quiz attempts are household-scoped. Profiles are readable and updatable inside the household; insert/delete stay on the caller's own row. Invite rows are not directly readable.
- **Storage.** Uploads go to `memories/{userId}/…`. Insert and delete are owner-only. Select is owner or same household. The app stores the object path and paints a signed URL (~10 minutes, refreshed earlier). Legacy public URLs are rewritten to a path and signed (`lib/memoryPhoto.ts`). Run `08` only after production serves signed URLs.
- **PIN.** Salted SHA-256 in `localStorage` (`lello:pin:{userId}`). It keeps a child out of Parent's Corner on an already-signed-in device. Forgot PIN uses `ReauthDialog`.
- **Demo.** `/?demo=1` is an invented local fixture. It does not write to Supabase. Preview re-auth and delete refuse to touch a real account.
- **Photos in transit.** Uploads are downscaled to JPEG when the browser can decode them (`lib/uploadMemoryPhoto.ts`).

## Enforce

- Keep RLS on. New tables get household policies and `household_id` stamping, matching `07_read_then_watch.sql`.
- Keep memories private. Leave the public-read policy dropped. Render photos through signed URLs.
- Keep Gemini and Google Books keys on the server. Core reading must work with the two Supabase public vars alone.
- Keep destructive actions confirmed in-app. Delete requires typing `DELETE` and offers export first.
- Use invented readers in fixtures, tests, screenshots, and PRs.
- Auth emails need the production origin and `/reset-password` on the Supabase allow list.

## Avoid over-engineering

Leave the current shape in place: Supabase Auth, household RLS, signed photo URLs, and a local PIN gate. Skip a new secret, a service-role key in the Next app, a custom auth stack, and a WAF project. Describe the PIN as a device gate. Leave cover fetching on `CoverImage`. `/api/search` is an optional Google Books lookup.

Known sharp edges: a registry URL is an unguessable user id that still publishes first names; `claim_gift` trusts the book id; `/api/search` is unauthenticated; Magic Log writes a reading log and leaves the shelf unchanged until someone adds the book. Fix those only when the change stays inside the current boundaries.
