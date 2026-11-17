-- 0004_difficulty.sql
-- Data for measuring question difficulty (Elo-style, computed in the app):
--   difficulty_votes            "How hard was this?" answers (1-5), asked only
--                               while a question has few attempts
--   first_attempts_for_difficulty()  everyone's first attempts, pseudonymised
--   question_difficulty_votes()      vote totals per question
--
-- NOTE: not yet run against the owner's database (see BLOCKERS.md).

create table public.difficulty_votes (
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  question_id text not null check (question_id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(question_id) <= 80),
  level       smallint not null check (level between 1 and 5),
  created_at  timestamptz not null default now(),
  primary key (user_id, question_id)
);

comment on table public.difficulty_votes is
  'One "how hard was this?" answer per user per question (1 very easy - 5 very hard).';

-- ---------------------------------------------------------------------------
-- Row level security: votes are personal. Users add and see only their own.
-- No update or delete: a first impression is recorded once.
-- ---------------------------------------------------------------------------

alter table public.difficulty_votes enable row level security;

-- Signed-in users can vote for themselves.
create policy "Users can add their own difficulty votes"
  on public.difficulty_votes
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

-- Signed-in users can see their own votes (so they aren't asked twice).
create policy "Users can read their own difficulty votes"
  on public.difficulty_votes
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.difficulty_votes from anon;

-- ---------------------------------------------------------------------------
-- Everyone's FIRST attempt at each question, for the Elo replay.
-- Users are replaced by a pseudonymous number (user_key) that is only
-- consistent within one call: no user ids or emails leave the database.
-- SECURITY DEFINER so it can read all attempts.
-- ---------------------------------------------------------------------------

create or replace function public.first_attempts_for_difficulty()
returns table (user_key integer, question_id text, correct boolean, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select
    (dense_rank() over (order by f.user_id))::integer as user_key,
    f.question_id,
    f.correct,
    f.created_at
  from (
    select distinct on (a.question_id, a.user_id) a.user_id, a.question_id, a.correct, a.created_at
    from public.attempts a
    order by a.question_id, a.user_id, a.created_at, a.id
  ) as f
  order by f.created_at;
$$;

comment on function public.first_attempts_for_difficulty() is
  'First attempt per user per question with pseudonymous user numbers, for difficulty ratings.';

revoke all on function public.first_attempts_for_difficulty() from public, anon;
grant execute on function public.first_attempts_for_difficulty() to authenticated;

-- ---------------------------------------------------------------------------
-- Vote totals per question (no personal data).
-- ---------------------------------------------------------------------------

create or replace function public.question_difficulty_votes()
returns table (question_id text, votes integer, mean_level numeric)
language sql
stable
security definer
set search_path = ''
as $$
  select v.question_id, count(*)::integer, avg(v.level)::numeric(4, 3)
  from public.difficulty_votes v
  group by v.question_id;
$$;

comment on function public.question_difficulty_votes() is
  'Per-question "how hard was this?" totals. No personal data.';

revoke all on function public.question_difficulty_votes() from public, anon;
grant execute on function public.question_difficulty_votes() to authenticated;
