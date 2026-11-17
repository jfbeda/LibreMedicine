-- 0002_attempts.sql
-- One row per answer a signed-in user submits.
--
-- Questions live as files in the repository, not in the database, so
-- question_id is the question's id (its filename) rather than a foreign key.
--
-- Trust note: the database does not know the right answers, so a user could
-- record false results for THEIR OWN attempts through the API. To stop that
-- skewing shared statistics, question_stats() counts only each user's FIRST
-- attempt at each question: one "vote" per person per question.
--
-- NOTE: not yet run against the owner's database (see BLOCKERS.md).

-- ---------------------------------------------------------------------------
-- Table
-- ---------------------------------------------------------------------------

create table public.attempts (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  question_id text not null check (question_id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(question_id) <= 80),
  chosen      text not null check (chosen in ('A', 'B', 'C', 'D', 'E')),
  correct     boolean not null,
  created_at  timestamptz not null default now()
);

comment on table public.attempts is
  'One row per answer submitted. Rows are never edited; they are deleted with the user.';

-- Fast "my history" and "stats for this question" lookups.
create index attempts_user_created_idx on public.attempts (user_id, created_at desc);
create index attempts_question_user_idx on public.attempts (question_id, user_id, created_at);

-- ---------------------------------------------------------------------------
-- Row level security
-- Attempts are personal: each user can add and see only their own.
-- There are deliberately NO update or delete policies: an answer, once given,
-- stays as given. Rows go when the user's account is deleted (cascade).
-- ---------------------------------------------------------------------------

alter table public.attempts enable row level security;

-- Signed-in users can record an answer for themselves, and only themselves.
create policy "Users can add their own attempts"
  on public.attempts
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

-- Signed-in users can see their own answer history, and nobody else's.
create policy "Users can read their own attempts"
  on public.attempts
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- Logged-out visitors get no access at all (no policies for anon), and we
-- also remove the table privileges Supabase grants by default.
revoke all on public.attempts from anon;

-- ---------------------------------------------------------------------------
-- Shared statistics without personal data
-- For every question: how many people have answered it and how many got it
-- right, using only each person's first attempt. SECURITY DEFINER so it can
-- count everyone's rows; it returns only totals, never who answered.
-- ---------------------------------------------------------------------------

create or replace function public.question_stats()
returns table (question_id text, people integer, correct integer)
language sql
stable
security definer
set search_path = ''
as $$
  select
    first_attempts.question_id,
    count(*)::integer as people,
    count(*) filter (where first_attempts.correct)::integer as correct
  from (
    select distinct on (a.question_id, a.user_id) a.question_id, a.correct
    from public.attempts a
    order by a.question_id, a.user_id, a.created_at, a.id
  ) as first_attempts
  group by first_attempts.question_id;
$$;

comment on function public.question_stats() is
  'Per-question totals from each user''s first attempt. No personal data.';

-- Only signed-in users may call it.
revoke all on function public.question_stats() from public, anon;
grant execute on function public.question_stats() to authenticated;
