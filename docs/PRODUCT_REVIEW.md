# Lello, before a public launch

Reviewed against the app as it stands on this branch, walked on a tablet-sized screen in light and in system dark, with an invented demo family only. This is a candid pass, the kind you give a friend before strangers download the thing.

Lello already knows what it is: a parent logging picture books and chapter books for more than one child, with streaks, a wish list, and a second parent. That focus is the best thing about it. The risk at launch is not that the idea is thin. The risk is that the first night a stranger tries it, the screen fights the room, the first ten minutes ask for too much setup, and a few trust decisions (photos, passwords, zoom) are not ready to be public.

The night theme in this branch fixes the worst of the glare. It does not, by itself, make bedtime logging feel designed.

## First run

Sign-up drops you into a fork: start a family, or join with a code. That fork is the right second-parent story, and it is the wrong first screen. A new parent has not earned a household diagram yet. They want to log the book that is still in their hand.

The create path then asks for the parent profile, then the child, then goals that default to numbers the parent did not choose. Nothing is logged until all of that is done. There is no sample shelf, no "we just read this," and no way to feel the product in under a minute. Empty Home after that is a giant zero. A giant zero is honest and a little cold.

Placeholder reader names also sit in the client before the profile loads. On a slow connection that is a flash of somebody else's family. Start from an empty list.

The wish-list registry and the invite code are good, later. They should not be part of minute one.

## The bedtime moment

This is the product. One hand, dim room, a child who will not wait while you aim at a small control.

What works: the type is large, the lifetime count is proud, Finish on a chapter book is one tap, and the bottom nav is three icons with big hit areas. After this branch, system dark no longer paints near-black behind white cards and a navy "3" you can barely see. Night is warm brown, cream type, amber actions. Light still looks like the app you already had, with the streak label darkened so it actually meets contrast on that orange card.

What still fails the lap test:

- Three floating buttons (Add, Magic Log, Discover) sit on top of the content. At story time you want one verb: we read it. Magic Log and Discover are daytime tools wearing party colors.
- Logging a known book is still "open it, then Read again," or Add, which is a multi-step modal (search, confirm, readers, note, photo). That is a lot of chrome for "Goodnight Moon, again."
- The Read then watch shelf is useful, and the line "Finished the book? Watch next" will be read out loud by a child who can see the screen. At 8pm that cue starts a negotiation. The match itself should feel like a note for another night, not an invitation to put a movie on now.
- Parent settings, including the theme control, sit behind the parent PIN. Auto follows the device, so most iPads will land in the right theme without a tap. The control is also in the reader menu so you are not locked out of it. Good. Do not add more settings there.

## Logging speed

The fast path is not fast enough for the book you read every night.

Heavy Rotation is three faded covers. A tap opens the book. Another tap logs it. Quick-add on Activity is a small plus. Magic Log is the actually-fast idea (say the sentence) and it depends on Gemini, a network round trip, and a model that can mis-hear a title. It also writes a reading log only. It does not put the book on the shelf, so the adaptation match never sees it until someone adds the book the long way.

Barcode scan is the right tool for a new library book and the wrong tool for a reread. The daily loop is rereads.

A strong version of this screen is a short list of "tonight's likely books" (currently reading, heavy rotation, due soon) each with a thumb-sized "Read" that logs for the active child and gets out of the way. Search stays behind Add.

## Information architecture

Three tabs is the right number. Home, Library, Activity. Do not add a fourth for movies.

The problem is what Home is asked to hold: lifetime count, due dates, streak, achievements, currently reading, read-then-watch, heavy rotation, and three FABs. Activity then repeats the streak and adds goals, a chart, and the feed. Parent's Corner is a fourth place that replaces the tabs entirely, so the parent loses the library until they exit. That swap is disorienting on a tablet.

`app/page.tsx` is about 1,370 lines. The views were extracted, which helped, and then the shell became the place every mutation, modal, toast, and prompt lives. Book detail is another 640 lines. Quiz is 490. You can still change a feature, but you cannot see the product in one file, and every new toast fights the others for the bottom of the screen. This branch added one more prompt there. It is the right behavior and a sign the shell is full.

Read then watch belongs on Home as a shelf, which it now does, and inside the book, which it already did. It should not become its own tab.

## Delightful, and cluttered

Delightful:

- The lifetime number. It is the emotional center. Keep it.
- Streaks and the small achievement chips. They celebrate without a share sheet.
- Chapter books with a day count and a Finish button. That matches how those books actually work.
- Who-read-to-whom. Quiet, and it matters later ("she read this one herself").
- The starter catalog. Forty-three real titles, matched locally, no new API. The badge and the one-tap save are the right weight, as long as Not now sticks, which it does on this device.
- Year in Books, as a parent moment, not a home widget.

Cluttered:

- Add, wand, and sparkles, all at once, every screen.
- Achievements, streak, goals, and the weekly chart telling the same "you are doing well" story three times before the feed.
- Wish list, occasions, shelves, memos, ratings, due dates, adaptations, and quizzes all living inside one book sheet. Each is defensible. Together the sheet is a control panel, not a book.

When you cut, cut toward the lap. Ratings and shelves can wait. The read cannot.

## Privacy, for a public family app

A few things are in good shape. Household RLS on the app tables is the right model. The registry is an RPC that exposes wish-list rows and display names, not the whole database. The parent PIN is documented as a local convenience, not account security.

These are not ready:

- Migration 05 makes the `memories` storage bucket public-read. Uploads are owner-scoped. Reads are not. Anyone with the URL can open a photo of a child. URLs leak through logs, sync, and browser history. This is the one I would not ship.
- There is no export and no account deletion. Factory reset wipes data for the signed-in household and is easy to tap next to Log out. A public app needs a boring, confirmed delete, and a way to take the reading log with you.
- "Forgot PIN" asks for the account password in `window.prompt`. That dialog is not your UI, it is not themed, and it teaches people to type their password into a browser prompt. Replace it with a real re-auth step, or with the reset-password email you now have a page for.
- The registry link is an unguessable user id, and it still publishes children's first names next to the books they want. Say that on the share button in plain language.
- The PIN hash lives in `localStorage`. Fine as a gate on an already-signed-in iPad. Do not describe it as protecting the account.

Reset and magic-link emails now pass an explicit redirect based on `window.location.origin` (`/reset-password` and `/`). That only works if those URLs are on the Supabase allow list for the project. Treat the dashboard setting as part of launch, not as an implementation detail.

## Performance

The illustrated avatars were about 36 MB. They are not anymore: six PNGs, roughly 130–160 KB each. That fix should stay. Do not "improve" them back to full-resolution exports.

What is still heavy for a bedtime PWA:

- `public/icon.png` is about 376 KB, and the header loads it as a tiny mark on the landing page. A 32 KB icon is enough.
- The signed-in app loads the whole library, every reading log, and every adaptation on boot, on the client. A family with a few hundred picture books will feel that on a phone. It will not fall over on day one. It will feel worse every year you succeed.
- There is a manifest and an Apple web-app title. There is no service worker. "Add to Home Screen" does not mean the shelf opens in a dead spot of the house. If you call it a PWA in the store listing, say what works offline (today: nothing).

Google Books and Gemini are optional and already fail soft. Keep them optional. The core loop has to work with Supabase alone.

## Accessibility

Contrast in the night theme was checked against WCAG AA for text: cream on the brown canvas, muted labels, amber buttons with dark type, the green "goal met" fill darkened so small labels clear 4.5:1. The light theme keeps the slate palette and bumps the old slate-400 labels up to a slate-500 equivalent, because the previous gray failed AA on white. The streak uses dark type on the bright orange instead of white.

Still short of a public bar:

- The viewport sets `userScalable: false` and `maximumScale: 1`. That blocks pinch zoom. Parents and grandparents will notice. Turn it off.
- A lot of controls are icon-only. Library, Home, and Activity now have names. The scanner, the two extra FABs, and several modal icons still do not.
- Focus is easy to lose. Many buttons set `focus:outline-none` and only some put a ring back. Keyboard and switch users on an iPad will feel that.
- `confirm()` and `prompt()` are not accessible dialogs, and they ignore the theme, so they flash the system UI in a dark room.
- The lifetime count is a number with no text alternative that says "3 books." A screen reader can read the digits. A heading that says whose count it is would help.

## What would embarrass a public launch

In rough order of how bad the morning after feels:

1. A child's photo reachable by anyone who has the link, because the bucket is public.
2. A white flash or a broken dark mode on an iPad at lights-out. The theme work is aimed at this. Re-test on a real iPad after the Supabase project picks up the build. Simulator dark mode is not Night Shift, and Night Shift is not dark mode. Both matter.
3. Asking for the account password in a browser prompt.
4. Pinch zoom disabled.
5. First run that ends on a zero before a single book is logged.
6. Three bright action buttons over the one number that matters.
7. "Watch next" during the bedtime read.
8. Calling it a PWA when it does not open offline.
9. Factory reset one tap away from log out, with no export.
10. Copy like "1 books" on the goal rows. Small, and it reads as unfinished the moment a parent opens settings.

## What to build next

Ranked by how much each one changes the product. Size is the change in this codebase, not a calendar guess. Launch-blocking means I would not put the app in strangers' hands until it is done.

1. **Private memory photos.** Stop public-read on `memories`. Serve signed URLs, keep owner-only write and delete, and add a one-time note in the migration so existing public objects are locked. Why: photos of children are the sharp edge of a family app. Size: M. Launch-blocking: yes.

2. **Real re-auth instead of `window.prompt`, and a confirmed delete.** Forgot-PIN should send the reset email or ask for the password inside your own form. Delete account should be a typed confirmation, export the logs as JSON or CSV first, and not sit next to Log out as "Factory Reset App." Why: trust, and you will get the email the first week. Size: M. Launch-blocking: yes for the password prompt and for delete; export can follow in the same PR if it stays small.

3. **Allow pinch zoom, and name the icon buttons.** Remove `userScalable: false`. Add accessible names and visible focus to scanner, Add, Magic Log, and Discover. Why: it is a small change with a large "this feels unfinished" cost. Size: S. Launch-blocking: yes for zoom.

4. **Tonight's stories.** A bedtime layout, not a new tab: the active child's currently-reading book and up to three heavy-rotation covers, each with one large Read button. Hide Magic Log and Discover until Add is opened. Dim the lifetime count slightly so the action is the book, not the score. Why: this is the lap. Size: M. Launch-blocking: no, once glare, photos, and zoom are fixed. It is still the change that makes the app feel made for the room.

5. **Move "watch next" off the pillow.** Keep the badge and the Home shelf. Change the finished-book cue to "Save for another night" and do not surface it in the same minute as Finish. The one-tap save can stay on the shelf in daylight. Why: the reward loop is the point of Read then watch, and the reward cannot be a screen during the read. Size: S. Launch-blocking: no.

6. **A first run that logs a book before it builds a household.** One child name, one book (search or "I'll type it"), one saved read, then the optional second parent and goals. Offer three starter covers from the adaptation catalog as tappable examples, clearly marked as samples until they add their own. Why: empty-state zero is where people decide you are work. Size: M. Launch-blocking: no, and it will move activation more than another setting.

7. **One Add button.** Magic Log and Discover move inside the Add sheet as "Type it in a sentence" and "Help me choose," off by default when there is no Gemini key. Why: the three orbs read as a different app sitting on top of Lello. Size: S. Launch-blocking: no.

8. **A kid-facing beat that is not a form.** After Finish, one full-screen moment in the child's name: the cover, a single sentence, a giant "I heard it" or "I read it." The parent-guided quiz stays behind "ask a question," with the encouraging templates you already have. Why: the child is in the lap and currently has nothing that is theirs. Size: M. Launch-blocking: no.

9. **Split the shell.** Move mutations into a small client module or hooks (`useLibrary`, `useAdaptations`) so `page.tsx` is layout, tabs, and which modal is open. Do it when you touch the file, not as a drive-by. Why: the next features will land in the wrong place if the file keeps growing. Size: M. Launch-blocking: no.

10. **Offline shell.** A service worker that caches the app shell, the last library list, and today's logs, and queues a read when the request fails. Supabase writes replay on reconnect. Why: bedtime Wi-Fi is a lie. Size: L. Launch-blocking: no, unless the store listing says offline.

11. **Don't load the entire history up front.** Page the activity feed, and compute the lifetime count with a count query or a stored tally. Why: the number you are proud of is the thing that will get slow. Size: M. Launch-blocking: no.

12. **Shrink the icon, and say what the registry shares.** A small PNG or SVG for the header and the manifest. On Share wish list, one line: "This link shows wish-list books and first names." Why: cheap trust and a lighter first paint. Size: S. Launch-blocking: no. Do it in the same PR as the photo bucket if you are already in that mood.

13. **Goals that understand picture books.** A daily goal of 2 is fine. The chart and the streak treat a reread the same as a new chapter book, which is correct for this product, and then they show the same fact on Home and Activity. Drop the duplicate streak from Activity once Tonight exists, and let the chart stay. Why: less chrome, same pride. Size: S. Launch-blocking: no.

14. **Read then watch, the morning after.** A single line on tomorrow's Home: "You finished Charlotte's Web. The movie can wait." One tap marks it saved, which you can already do. No trailer, no streaming deep link, no new API. Why: that is the reward loop without a second product. Size: S. Launch-blocking: no.

15. **Confirm the Supabase URL allow list in the launch checklist.** Redirects in code are not enough. Add `/reset-password` and the site origin to the auth allow list, and send yourself one reset email on production before you tell anyone. Why: the page exists and the email will still bounce if the project is misconfigured. Size: S. Launch-blocking: yes, as setup, not as more UI.

## The next two PRs

**PR 1 — Trust, before anyone else installs it.** Private `memories` reads, replace the password `prompt`, allow pinch zoom, name the remaining icon buttons, and verify the reset-email redirect against the live Supabase project. Include a confirmed delete if it stays inside the same account screen. No new surfaces.

**PR 2 — Tonight.** The bedtime layout: likely books, one Read button each, Magic Log and Discover tucked into Add, and the watch cue rewritten so it waits until morning. That is the version worth showing a friend with a kid on their lap.

Do not start with a visual rebrand, a fourth tab, or a streaming integration. The catalog you have is enough. The room is the rest of the work.
