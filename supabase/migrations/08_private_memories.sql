-- ============================================================
-- LELLO — Migration 08: Private memory photos
-- The memories bucket was public-read (migration 05). Anyone with
-- the URL could open a photo. This makes the bucket private, drops
-- that public policy, and lets the owner and their household read
-- through signed URLs. Insert and delete stay owner-only.
--
-- Existing objects are not moved or renamed. The app reads them by
-- turning the stored public URL (or storage path) into a short-lived
-- signed URL. Owners keep access after this runs.
--
-- WHEN TO RUN
-- Run this AFTER the app build that requests signed URLs is live in
-- production. Do not run it first. The previous build still uses
-- public URLs, and those stop working the moment this migration
-- commits. Signed URLs already work while the bucket is public, so
-- the new build is safe to deploy before this SQL.
--
-- Idempotent — safe to re-run.
-- Run in: Supabase Dashboard → SQL Editor → New query → Run
-- ============================================================

insert into storage.buckets (id, name, public)
values ('memories', 'memories', false)
on conflict (id) do update set public = false;

-- Owner uploads into their own folder (first path segment = their uid).
drop policy if exists "memories owner insert" on storage.objects;
create policy "memories owner insert"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'memories'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Owner deletes their own photos. Household partners cannot.
drop policy if exists "memories owner delete" on storage.objects;
create policy "memories owner delete"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'memories'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Public read goes away. Do not recreate it.
drop policy if exists "memories public read" on storage.objects;

-- Owner, and anyone in the same household, can read. Signed URLs are
-- issued only when this select policy allows it.
drop policy if exists "memories household read" on storage.objects;
create policy "memories household read"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'memories'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (
        select 1
        from public.household_members owner_member
        join public.household_members viewer
          on viewer.household_id = owner_member.household_id
        where owner_member.user_id::text = (storage.foldername(name))[1]
          and viewer.user_id = auth.uid()
      )
    )
  );
