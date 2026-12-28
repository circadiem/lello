# Product

Lello is a family reading log for the lap. A parent holds the iPad at lights-out, logs the book that is still in their hand, and keeps a shelf, streaks, and a wish list for more than one child. Reading stays the center of the app.

`docs/PRODUCT_REVIEW.md` is the candid launch critique. `docs/LAUNCH_CHECKLIST.md` is the production setup list. This page is the standing product bar those notes assume.

## Principles

- Three tabs: Home, Library, Activity. Home sits in the middle of the bottom nav. Movies live on a book and on a Home shelf.
- The daily loop is a reread. Tonight offers the in-progress chapter book and up to three likely titles, each with one **Read**. Search, barcode, Magic Log, and Discover stay behind **Add**.
- Read Then Watch is a later-night reward. The bundled catalog in `lib/adaptations-seed.ts` matches locally (43 titles, no extra API). After Finish, the cue is **Save for another night**. The Home line `You finished X. The movie can wait.` appears only before 5:00pm local, and only when the finish was on an earlier calendar day (`lib/tonight.ts`).
- First run logs one book before it builds a household. One child first name, then search, type-it, or a marked sample, then **We read it tonight**. Invite code, goals, and the wish list wait until Home. A household that already has readers never sees this flow (`lib/firstRun.ts`).
- The core loop works with Supabase alone. Google Books and Gemini stay optional and fail soft. `/api/assistant` only reports whether Gemini is configured; Magic Log and Discover hide when it is not.
- Who-read-to-whom (`Read to`, `Together`, `Solo`) is quiet on purpose. The lifetime count is the proud number. Keep both.
- Fixtures, tests, and screenshots use invented readers. The demo family is Rowan, Nell, and Grown-ups (`/?demo=1`).

## Core flows

1. **Sign in.** Landing supports password, magic link, and reset. Reset lands on `/reset-password`. Redirects use `window.location.origin`; the Supabase allow list is part of launch (`docs/LAUNCH_CHECKLIST.md`).
2. **First run.** Name → optional join code → first book → first Home (`Pip read The Gruffalo. That's one.`). Setup cards (invite, goal, wish) are dismissible.
3. **Tonight.** One-tap Read logs for the active child and offers Undo. Chapter books stay in progress until Finish.
4. **Add.** Search, ISBN scan, owned / borrowed / wish list, optional photo and quote. **Type it in a sentence** and **Help me choose** appear only when assistant tools are on.
5. **Read Then Watch.** Match prompt, book section, Home shelf, parent-guided quiz (`lib/quizTemplates.ts`). No trailer, no streaming deep link.
6. **Activity.** Goals, weekly chart, feed, memories (photo + quote).
7. **Parent's Corner.** The last reader slot (default name Grown-ups) opens settings behind a local PIN: children, goals, invite code, theme, Year in Books, export, delete.
8. **Second parent.** A 6-character invite, seven days, joins the same household. Joining does not merge a previous solo library.
9. **Registry.** `/registry/[userId]` shows unpurchased wish-list books and first names. Share copy already says that.

## Public-launch bar

Already in the product, and not optional to keep:

- Household RLS on app tables. Registry and invite access go through `SECURITY DEFINER` RPCs.
- Memory photos in a private `memories` bucket, painted with short-lived signed URLs (migration `08`, after the signed-URL build is live).
- In-app re-auth for Forgot PIN, typed `DELETE` plus JSON/CSV export, pinch zoom allowed.
- Night theme that stays readable in a dim room. First Home after a logged book.

Still true of the current app:

- There is no service worker. The installed app does not open offline.
- The signed-in client still loads the household library, logs, and adaptations on boot.
- Production still needs the auth URL allow list and one real reset email (`docs/LAUNCH_CHECKLIST.md`).

## Non-goals

Do not add a fourth tab, a streaming API, or a new secret (`AGENTS.md`). Do not start with a visual rebrand. Do not put a movie cue on the pillow. Do not treat the parent PIN as account security. Do not put real family names or photos in the repo.
