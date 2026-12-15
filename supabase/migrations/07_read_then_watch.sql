-- ============================================================
-- LELLO — Migration 07: Read Then Watch (adaptations + kid quizzes)
-- Additive and idempotent — safe to run on a fresh project after 06
-- or re-run on an existing household database.
-- Run in: Supabase Dashboard → SQL Editor → New query → Run
-- ============================================================

-- ---------- 1. Tables ----------

create table if not exists public.adaptations (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  household_id  uuid references public.households(id),
  book_title    text not null,          -- matches reading_logs.book_title / library.title
  book_author   text,
  library_id    uuid references public.library(id) on delete set null,  -- optional
  title         text not null,          -- adaptation title
  media_type    text not null default 'film' check (media_type in ('film','tv','short','other')),
  release_year  int,
  platform      text,                   -- where to watch, free text
  status        text not null default 'want' check (status in ('want','watched','skipped')),
  watched_at    timestamptz,
  rating        int default 0 check (rating between 0 and 5),
  notes         text,
  created_at    timestamptz default now()
);

create table if not exists public.quizzes (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  household_id   uuid references public.households(id),
  book_title     text not null,
  adaptation_id  uuid references public.adaptations(id) on delete set null,
  reading_log_id uuid references public.reading_logs(id) on delete set null,
  reader_name    text,
  questions      jsonb not null default '[]'::jsonb,  -- [{prompt, choices?, answer?}]
  created_at     timestamptz default now()
);

create table if not exists public.quiz_attempts (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  household_id  uuid references public.households(id),
  quiz_id       uuid not null references public.quizzes(id) on delete cascade,
  reader_name   text not null,
  answers       jsonb not null default '[]'::jsonb,
  score         int,
  total         int,
  completed_at  timestamptz default now()
);

-- Ensure columns exist if tables were partially created earlier
alter table public.adaptations   add column if not exists household_id   uuid references public.households(id);
alter table public.adaptations   add column if not exists library_id     uuid references public.library(id) on delete set null;
alter table public.adaptations   add column if not exists book_author    text;
alter table public.adaptations   add column if not exists release_year   int;
alter table public.adaptations   add column if not exists platform       text;
alter table public.adaptations   add column if not exists watched_at     timestamptz;
alter table public.adaptations   add column if not exists rating         int default 0;
alter table public.adaptations   add column if not exists notes          text;

alter table public.quizzes       add column if not exists household_id   uuid references public.households(id);
alter table public.quizzes       add column if not exists adaptation_id  uuid references public.adaptations(id) on delete set null;
alter table public.quizzes       add column if not exists reading_log_id uuid references public.reading_logs(id) on delete set null;
alter table public.quizzes       add column if not exists reader_name    text;

alter table public.quiz_attempts add column if not exists household_id   uuid references public.households(id);
alter table public.quiz_attempts add column if not exists score          int;
alter table public.quiz_attempts add column if not exists total          int;

-- ---------- 2. Indexes ----------

create index if not exists idx_adaptations_household_book
  on public.adaptations (household_id, book_title);

create index if not exists idx_quizzes_household_book
  on public.quizzes (household_id, book_title);

create index if not exists idx_quiz_attempts_household_quiz
  on public.quiz_attempts (household_id, quiz_id);

create index if not exists idx_quiz_attempts_household_completed
  on public.quiz_attempts (household_id, completed_at desc);

-- ---------- 3. Household stamping triggers ----------
-- Reuses public.stamp_household() defined in migration 06_households.sql.

drop trigger if exists stamp_household_adaptations on public.adaptations;
create trigger stamp_household_adaptations before insert on public.adaptations
  for each row execute function public.stamp_household();

drop trigger if exists stamp_household_quizzes on public.quizzes;
create trigger stamp_household_quizzes before insert on public.quizzes
  for each row execute function public.stamp_household();

drop trigger if exists stamp_household_quiz_attempts on public.quiz_attempts;
create trigger stamp_household_quiz_attempts before insert on public.quiz_attempts
  for each row execute function public.stamp_household();

-- ---------- 4. Row-Level Security (household-scoped, no anon access) ----------

alter table public.adaptations   enable row level security;
alter table public.quizzes       enable row level security;
alter table public.quiz_attempts enable row level security;

drop policy if exists "adaptations_household" on public.adaptations;
create policy "adaptations_household" on public.adaptations
  for all using (household_id = public.current_household_id())
  with check (household_id = public.current_household_id() or household_id is null);

drop policy if exists "quizzes_household" on public.quizzes;
create policy "quizzes_household" on public.quizzes
  for all using (household_id = public.current_household_id())
  with check (household_id = public.current_household_id() or household_id is null);

drop policy if exists "quiz_attempts_household" on public.quiz_attempts;
create policy "quiz_attempts_household" on public.quiz_attempts
  for all using (household_id = public.current_household_id())
  with check (household_id = public.current_household_id() or household_id is null);

notify pgrst, 'reload schema';
