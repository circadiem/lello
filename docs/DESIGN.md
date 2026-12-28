# Design

Lello is a mobile-first PWA used on a tablet in a dim room, often with one hand. The layout, type, and controls follow that room. Tokens live in `app/globals.css`. Components use those names (`bg-canvas`, `text-ink`, `bg-fill`).

## Themes

Light stays on the slate/paper palette (`#f8fafc` canvas, `#0f172a` ink). Dark is the bedtime theme: warm brown canvas `#1c1814`, cream type `#f4ece3`, amber actions `#e4b06a`. Night uses no pure black and no pure white.

Preference is `light` | `dark` | `auto`, stored as `lello-theme`. Auto follows the device. `THEME_BOOT` in `lib/theme.ts` paints `html[data-theme]` before first paint so Night Shift is not a white flash. The control is a three-way radio (`ThemeToggle`) on the landing page, in the reader menu, and in Parent's Corner.

## Layout

- Signed-in chrome is a single column, `max-w-lg`, with safe-area padding. Header is fixed: barcode scan on the left, reader avatar on the right.
- Bottom nav is three named icons (Library, Home, Activity), large hit areas, `rounded-t-[2.5rem]`. Home is the center icon.
- One floating **Add** button sits above the nav. Magic Log and Discover are rows inside the Add sheet.
- Parent's Corner replaces the tabs and the Add button until the parent exits. Keep that as the settings surface.
- Cards use large radii (`rounded-[2rem]` / `rounded-[2.5rem]`), `bg-surface`, `border-line`. Primary actions are at least `min-h-14`.
- Toasts, Undo, the finish prompt, and the adaptation match share the band above the nav. A new prompt stacks with those.

## Type and color

Inter is the only UI face (`app/layout.tsx`). Titles are extrabold and tight. Section labels are 10px, uppercase, tracking-widest, `text-faint`. Counts use `font-mono-tabular`.

Home order is the bedtime order: Tonight, optional morning-after line, lifetime count, optional setup card, due-soon, streak, achievements, Read then watch. Tonight rows are a cover, the title, a short note (`Still reading`, `Read 3 times`, `Due tomorrow`), and a thumb-sized **Read**.

Accent, good, info, danger, streak, magic, discover, and year each have token pairs. Night remaps those tokens, so component color comes from the token.

## Components

- Icons are `lucide-react`. Icon-only controls need an accessible name (`Add a book`, `Scan a barcode`, `Reader menu`, tab names).
- Covers, avatars, and memory photos go through `CoverImage` (plain `<img>`), because cover hosts are arbitrary.
- Dialogs are in-app (`ConfirmDialog`, `ReauthDialog`, `DeleteAccountDialog`, `PinModal`).
- Focus: `globals.css` draws a 2px `:focus-visible` ring. If a control sets `focus:outline-none`, put a visible ring back.
- Viewport allows pinch zoom (`width=device-width`, `initial-scale=1`).
- Illustrated avatars in `public/avatars/` are small PNGs. Keep them that way.

## Copy and motion

Copy is short and spoken: `We read it tonight`, `The movie can wait.`, `This link shows wish-list books and first names.` Samples in first run are labeled Sample. Empty Tonight says to add the book in your hand.

Motion is light (`active:scale-95`, short fades). Screenshot walks use a tablet viewport (834×1194) in light and dark. A layout change has to hold at that width.
