-- ============================================================
-- LELLO — Migration 09: Assistant Bridge tokens
-- Household-scoped, hashed, revocable tokens so a parent-approved
-- assistant can read current/recent books and log a title onto the
-- shelf. Plaintext tokens are never stored. Direct table access is
-- closed; create/list/revoke and the bridge reads go through
-- SECURITY DEFINER RPCs.
--
-- No new app secret and no service-role key. The Next.js routes
-- call these RPCs with the public anon key; the bearer token is
-- the household credential.
--
-- Idempotent — safe to re-run.
-- Run in: Supabase Dashboard → SQL Editor → New query → Run
-- after migrations 01–08.
-- ============================================================

create table if not exists public.household_api_tokens (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references public.households(id) on delete cascade,
  token_hash    text not null unique,
  token_prefix  text not null,
  label         text not null default 'Assistant Bridge',
  created_by    uuid references auth.users(id) on delete set null,
  created_at    timestamptz not null default now(),
  last_used_at  timestamptz,
  revoked_at    timestamptz
);

create index if not exists idx_household_api_tokens_household
  on public.household_api_tokens (household_id, created_at desc);

alter table public.household_api_tokens enable row level security;

-- Invites are the precedent: the secret table is not readable from
-- the client. All household access goes through the RPCs below.
drop policy if exists "household_api_tokens_deny" on public.household_api_tokens;

revoke all on table public.household_api_tokens from anon, authenticated;

create or replace function public.hash_assistant_token(raw_token text)
returns text
language sql
immutable
set search_path = public
as $$
  select encode(sha256(convert_to(raw_token, 'UTF8')), 'hex');
$$;

create or replace function public.assistant_token_household(raw_token text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  hid uuid;
begin
  if raw_token is null or raw_token !~ '^lello_asst_[0-9a-f]{64}$' then
    return null;
  end if;

  update public.household_api_tokens
     set last_used_at = now()
   where token_hash = public.hash_assistant_token(raw_token)
     and revoked_at is null
  returning household_id into hid;

  return hid;
end;
$$;

create or replace function public.create_assistant_token()
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  hid uuid := public.current_household_id();
  raw text;
  prefix text;
  new_id uuid;
  created timestamptz;
  active_count int;
begin
  if hid is null or auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  select count(*) into active_count
    from public.household_api_tokens
   where household_id = hid
     and revoked_at is null;

  if active_count >= 5 then
    raise exception 'Revoke an unused Assistant Bridge token before creating another.';
  end if;

  raw := 'lello_asst_'
    || replace(gen_random_uuid()::text, '-', '')
    || replace(gen_random_uuid()::text, '-', '');
  prefix := substr(raw, 1, 19);

  insert into public.household_api_tokens (
    household_id, token_hash, token_prefix, created_by
  ) values (
    hid, public.hash_assistant_token(raw), prefix, auth.uid()
  )
  returning id, created_at into new_id, created;

  return json_build_object(
    'id', new_id,
    'token', raw,
    'prefix', prefix,
    'created_at', created
  );
end;
$$;

create or replace function public.list_assistant_tokens()
returns json
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  hid uuid := public.current_household_id();
begin
  if hid is null or auth.uid() is null then
    return '[]'::json;
  end if;

  return coalesce((
    select json_agg(json_build_object(
      'id', id,
      'prefix', token_prefix,
      'label', label,
      'created_at', created_at,
      'last_used_at', last_used_at,
      'revoked_at', revoked_at
    ) order by created_at desc)
    from public.household_api_tokens
    where household_id = hid
  ), '[]'::json);
end;
$$;

create or replace function public.revoke_assistant_token(token_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  hid uuid := public.current_household_id();
  updated int;
begin
  if hid is null or auth.uid() is null then
    return false;
  end if;

  update public.household_api_tokens
     set revoked_at = now()
   where id = token_id
     and household_id = hid
     and revoked_at is null;

  get diagnostics updated = row_count;
  return updated > 0;
end;
$$;

create or replace function public.assistant_bridge_reading(
  raw_token text,
  since_at timestamptz default null,
  result_limit int default 20
)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  hid uuid;
  lim int := greatest(1, least(coalesce(result_limit, 20), 50));
  readers json;
  currently json;
  finished json;
  queued json;
  watched json;
  reading_titles text[];
  finished_titles text[];
  queued_titles text[];
  theme_titles text[];
begin
  hid := public.assistant_token_household(raw_token);
  if hid is null then
    return json_build_object('ok', false, 'error', 'unauthorized');
  end if;

  select coalesce(p.readers, '[]'::jsonb)::json
    into readers
    from public.profiles p
   where p.household_id = hid
   order by p.created_at asc
   limit 1;
  if readers is null then
    readers := '[]'::json;
  end if;

  select coalesce(json_agg(row_to_json(item)), '[]'::json)
    into currently
    from (
      select g.book_title as title,
             coalesce(nullif(b.author, ''), nullif(g.book_author, ''), '') as author,
             g.reader_name,
             g.started_at
        from public.reading_logs g
        left join public.library b
          on b.household_id = hid
         and lower(trim(b.title)) = lower(trim(g.book_title))
       where g.household_id = hid
         and g.started_at is not null
         and g."timestamp" is null
       order by g.started_at desc
       limit lim
    ) item;

  select coalesce(json_agg(row_to_json(item)), '[]'::json)
    into finished
    from (
      select g.book_title as title,
             coalesce(nullif(b.author, ''), nullif(g.book_author, ''), '') as author,
             g.reader_name,
             g."timestamp" as finished_at
        from public.reading_logs g
        left join public.library b
          on b.household_id = hid
         and lower(trim(b.title)) = lower(trim(g.book_title))
       where g.household_id = hid
         and g."timestamp" is not null
         and (since_at is null or g."timestamp" >= since_at)
       order by g."timestamp" desc
       limit lim
    ) item;

  select coalesce(json_agg(row_to_json(item)), '[]'::json)
    into queued
    from (
      select a.book_title,
             a.title,
             a.media_type,
             a.status,
             a.watched_at
        from public.adaptations a
       where a.household_id = hid
         and a.status = 'want'
       order by a.created_at desc
       limit lim
    ) item;

  select coalesce(json_agg(row_to_json(item)), '[]'::json)
    into watched
    from (
      select a.book_title,
             a.title,
             a.media_type,
             a.status,
             a.watched_at
        from public.adaptations a
       where a.household_id = hid
         and a.status = 'watched'
         and (since_at is null or a.watched_at is null or a.watched_at >= since_at)
       order by a.watched_at desc nulls last
       limit lim
    ) item;

  select coalesce(array_agg(title order by ord), '{}')
    into reading_titles
    from (
      select distinct on (lower(trim(elem->>'title'))) elem->>'title' as title, ord
        from json_array_elements(currently) with ordinality as t(elem, ord)
       order by lower(trim(elem->>'title')), ord
    ) uniq;

  select coalesce(array_agg(title order by ord), '{}')
    into finished_titles
    from (
      select distinct on (lower(trim(elem->>'title'))) elem->>'title' as title, ord
        from json_array_elements(finished) with ordinality as t(elem, ord)
       order by lower(trim(elem->>'title')), ord
    ) uniq;

  select coalesce(array_agg(title order by ord), '{}')
    into queued_titles
    from (
      select distinct on (lower(trim(elem->>'book_title'))) elem->>'book_title' as title, ord
        from json_array_elements(queued) with ordinality as t(elem, ord)
       order by lower(trim(elem->>'book_title')), ord
    ) uniq;

  select coalesce(array_agg(title), '{}')
    into theme_titles
    from (
      select title
        from unnest(reading_titles || finished_titles || queued_titles) with ordinality as t(title, ord)
       group by title
       order by min(ord)
    ) merged;

  return json_build_object(
    'ok', true,
    'data', json_build_object(
      'readers', readers,
      'currently_reading', currently,
      'recently_finished', finished,
      'watch', json_build_object('queued', queued, 'watched', watched),
      'summary', json_build_object(
        'currently_reading', case
          when coalesce(array_length(reading_titles, 1), 0) = 0
            then 'No chapter book is in progress.'
          else 'Currently reading ' || array_to_string(reading_titles, ', ') || '.'
        end,
        'recently_finished', case
          when coalesce(array_length(finished_titles, 1), 0) = 0
            then 'No recently finished books in this window.'
          else 'Recently finished ' || array_to_string(finished_titles, ', ') || '.'
        end,
        'watch', case
          when coalesce(array_length(queued_titles, 1), 0) = 0
            then 'Nothing is queued to watch.'
          else 'Queued to watch ' || array_to_string(queued_titles, ', ') || '.'
        end,
        'theme_titles', to_json(theme_titles)
      )
    )
  );
end;
$$;

create or replace function public.assistant_bridge_log_book(
  raw_token text,
  book_title text,
  book_author text default '',
  book_notes text default null,
  book_date timestamptz default null,
  book_status text default 'owned'
)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  hid uuid;
  owner uuid;
  clean_title text := trim(regexp_replace(coalesce(book_title, ''), '[[:space:]]+', ' ', 'g'));
  clean_author text := trim(coalesce(book_author, ''));
  clean_notes text := nullif(trim(coalesce(book_notes, '')), '');
  status text := coalesce(nullif(trim(book_status), ''), 'owned');
  existing public.library%rowtype;
  inserted public.library%rowtype;
  ownership text;
  wish boolean;
begin
  hid := public.assistant_token_household(raw_token);
  if hid is null then
    return json_build_object('ok', false, 'error', 'unauthorized');
  end if;

  if clean_title = '' or char_length(clean_title) > 200 then
    return json_build_object('ok', false, 'error', 'invalid');
  end if;
  if char_length(clean_author) > 200 then
    return json_build_object('ok', false, 'error', 'invalid');
  end if;
  if clean_notes is not null and char_length(clean_notes) > 500 then
    return json_build_object('ok', false, 'error', 'invalid');
  end if;
  if status not in ('owned', 'borrowed', 'wishlist', 'reading', 'finished') then
    return json_build_object('ok', false, 'error', 'invalid');
  end if;

  select *
    into existing
    from public.library
   where household_id = hid
     and lower(trim(title)) = lower(clean_title)
   order by created_at asc
   limit 1;

  if found then
    return json_build_object(
      'ok', true,
      'data', json_build_object(
        'created', false,
        'book', json_build_object(
          'id', existing.id,
          'title', existing.title,
          'author', coalesce(existing.author, ''),
          'ownership_status', existing.ownership_status,
          'in_wishlist', existing.in_wishlist,
          'memo', existing.memo
        )
      )
    );
  end if;

  select t.created_by
    into owner
    from public.household_api_tokens t
   where t.token_hash = public.hash_assistant_token(raw_token)
     and t.revoked_at is null
   limit 1;

  if owner is null or not exists (
    select 1 from public.household_members m
     where m.household_id = hid and m.user_id = owner
  ) then
    select m.user_id into owner
      from public.household_members m
     where m.household_id = hid
     order by m.created_at asc
     limit 1;
  end if;

  if owner is null then
    return json_build_object('ok', false, 'error', 'unauthorized');
  end if;

  ownership := case when status = 'borrowed' then 'borrowed' else 'owned' end;
  wish := status = 'wishlist';

  insert into public.library (
    user_id, household_id, title, author, ownership_status, in_wishlist,
    rating, memo, shelves, created_at
  ) values (
    owner, hid, clean_title, clean_author, ownership, wish,
    0, clean_notes, '{}', coalesce(book_date, now())
  )
  returning * into inserted;

  return json_build_object(
    'ok', true,
    'data', json_build_object(
      'created', true,
      'book', json_build_object(
        'id', inserted.id,
        'title', inserted.title,
        'author', coalesce(inserted.author, ''),
        'ownership_status', inserted.ownership_status,
        'in_wishlist', inserted.in_wishlist,
        'memo', inserted.memo
      )
    )
  );
end;
$$;

revoke all on function public.hash_assistant_token(text) from public, anon, authenticated;
revoke all on function public.assistant_token_household(text) from public, anon, authenticated;

grant execute on function public.create_assistant_token() to authenticated;
grant execute on function public.list_assistant_tokens() to authenticated;
grant execute on function public.revoke_assistant_token(uuid) to authenticated;
grant execute on function public.assistant_bridge_reading(text, timestamptz, int) to anon, authenticated;
grant execute on function public.assistant_bridge_log_book(text, text, text, text, timestamptz, text) to anon, authenticated;

notify pgrst, 'reload schema';
