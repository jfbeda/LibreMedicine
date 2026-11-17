-- 0003_ratings.sql
-- Question ratings: after answering, users are sometimes asked how good a
-- question was (1-5 stars, plus optional "unclear" and "explanation not
-- helpful" ticks). One rating per user per question; users may change it.
--
-- NOTE: not yet run against the owner's database (see BLOCKERS.md).

create table public.ratings (
  user_id                uuid not null default auth.uid() references auth.users (id) on delete cascade,
  question_id            text not null check (question_id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(question_id) <= 80),
  stars                  smallint not null check (stars between 1 and 5),
  unclear                boolean not null default false,
  unhelpful_explanation  boolean not null default false,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now(),
  primary key (user_id, question_id)
);

comment on table public.ratings is
  'One rating per user per question (1-5 stars and two optional flags).';

create index ratings_question_idx on public.ratings (question_id);

-- Keep updated_at current when a user changes their rating.
create or replace function public.touch_rating()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger ratings_touch
  before update on public.ratings
  for each row execute function public.touch_rating();

-- ---------------------------------------------------------------------------
-- Row level security: ratings are personal. Users add, see and change only
-- their own. No delete policy: a rating can be changed but not removed (it
-- goes when the account is deleted).
-- ---------------------------------------------------------------------------

alter table public.ratings enable row level security;

-- Signed-in users can rate a question for themselves.
create policy "Users can add their own ratings"
  on public.ratings
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

-- Signed-in users can see their own ratings (to know what they've rated).
create policy "Users can read their own ratings"
  on public.ratings
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- Signed-in users can change their own ratings, and cannot move them to someone else.
create policy "Users can change their own ratings"
  on public.ratings
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.ratings from anon;

-- ---------------------------------------------------------------------------
-- Shared totals without personal data, for quality ranking (Wilson lower
-- bound, computed in the app). SECURITY DEFINER so it can read everyone's
-- ratings; it returns only per-question totals.
-- ---------------------------------------------------------------------------

create or replace function public.question_rating_stats()
returns table (
  question_id text,
  ratings integer,
  mean_stars numeric,
  unclear integer,
  unhelpful_explanation integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    r.question_id,
    count(*)::integer,
    avg(r.stars)::numeric(4, 3),
    count(*) filter (where r.unclear)::integer,
    count(*) filter (where r.unhelpful_explanation)::integer
  from public.ratings r
  group by r.question_id;
$$;

comment on function public.question_rating_stats() is
  'Per-question rating totals for quality ranking. No personal data.';

revoke all on function public.question_rating_stats() from public, anon;
grant execute on function public.question_rating_stats() to authenticated;
