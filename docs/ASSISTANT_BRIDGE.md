# Assistant Bridge

A parent can mint a household token in Parent's Corner and give it to a trusted assistant (for example a nightly recap or a homeschool planner). The assistant can read what the household is reading and add a mentioned book to the shelf. Reading stays in the Lello app; this is a narrow read-and-log door, not a second product.

The token is a household credential. It is not a new app secret, and the Next.js routes do not use a service-role key.

## Setup

1. Run migrations `01`–`08` if they are not already applied.
2. Run `supabase/migrations/09_assistant_bridge.sql` in the Supabase SQL editor.
3. Sign in, open Parent's Corner, and create an **Assistant Bridge** token. Copy it immediately. Lello stores only a SHA-256 hash and will not show the plaintext again.
4. Revoke a token from the same panel if it leaks or the assistant should lose access.

Demo mode (`/?demo=1`) never mints a live token and never reads a real household.

## Auth

Send the token as a bearer header:

```http
Authorization: Bearer lello_asst_…
```

Missing, malformed, unknown, or revoked tokens return `401` with `{ "error": "unauthorized" }`. A token only sees its own household.

## Read

`GET /api/bridge/reading`

Optional query:

- `since` — ISO date or timestamp. Filters recently finished books and watched adaptations.
- `limit` — 1 to 50. Default 20.

```bash
curl -sS -H "Authorization: Bearer $LELLO_ASSISTANT_TOKEN" \
  "https://YOUR_ORIGIN/api/bridge/reading?since=2026-12-01&limit=10"
```

The JSON includes:

- `readers` — first names on the household profile
- `currently_reading` — chapter books with a start date and no finish timestamp
- `recently_finished` — finished reads, newest first
- `watch.queued` / `watch.watched` — Read Then Watch rows (`want` / `watched`)
- `summary` — short lines and `theme_titles` for planning

Photos, quotes, memos, invite codes, and account email are not included.

## Log a book

`POST /api/bridge/books`

```bash
curl -sS -X POST "https://YOUR_ORIGIN/api/bridge/books" \
  -H "Authorization: Bearer $LELLO_ASSISTANT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"The Hobbit","author":"J. R. R. Tolkien","notes":"Named at supper.","status":"owned"}'
```

Body:

| Field | Required | Notes |
| --- | --- | --- |
| `title` | yes | 1–200 characters after trim |
| `author` | no | up to 200 characters |
| `notes` | no | stored as the library memo on create |
| `date` | no | ISO date or timestamp; used as `created_at` |
| `status` | no | `owned` (default), `borrowed`, `wishlist`, `reading`, or `finished`. `reading` and `finished` still add the title to the shelf as owned. |

The write is idempotent on title, ignoring case and extra spaces. A second POST for the same household title returns the existing row with `"created": false` and HTTP 200. A new row returns HTTP 201.

This adds the book to the library. It does not write a reading log.

## Settings

Parent's Corner → Assistant Bridge: create, copy once, revoke, and copy the `curl` snippet. At most five active tokens per household.
