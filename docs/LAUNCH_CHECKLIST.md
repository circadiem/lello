# Launch checklist

Do these on the production Supabase project before telling anyone the app is open. Code redirects are not enough on their own.

## Auth URLs

In Supabase: Authentication → URL configuration.

- **Site URL** is the production origin, for example `https://lello.vercel.app`.
- **Redirect allow list** includes that origin and the reset page:
  - `https://lello.vercel.app`
  - `https://lello.vercel.app/`
  - `https://lello.vercel.app/reset-password`
- Add the same three for any preview origin you still send mail from.

Password reset, magic link, and signup confirmation all use `window.location.origin`. A URL missing from this list is rejected, and the email looks broken.

## Migration 08, after the new app is live

`08_private_memories.sql` makes the `memories` bucket private. The previous production build still loads photos with public URLs, and those stop working the moment the SQL runs.

1. Merge the trust-pass pull request.
2. Wait until production is serving that build (signed URLs).
3. Then run `supabase/migrations/08_private_memories.sql` in the Supabase SQL editor.

Do not run the SQL first. Signed URLs already work while the bucket is still public, so the new build is safe before the migration. After the SQL, only the owner and their household can read a photo, and only through a short-lived signed URL.

## Reset email

Send one password-reset email to yourself from the production site. Open it and confirm it lands on `/reset-password` and accepts a new password. That is the same page the in-app "Send me a reset email" button uses.

## Migration 09, Assistant Bridge

After `08` is in place, run `supabase/migrations/09_assistant_bridge.sql`. Then open Parent's Corner, create a token, and confirm `GET /api/bridge/reading` returns 401 without the header and JSON with `Authorization: Bearer …`. Revoke the token and confirm the same call returns 401. Details are in `docs/ASSISTANT_BRIDGE.md`.
