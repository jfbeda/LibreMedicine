-- 0010_community_quality.sql
-- Progressive downvoting (task 16.4).
--   * Rating totals and open-report counts become readable without signing in.
--     They are totals only (no personal data), and this lets question lists be
--     ranked on fast, cached pages.
--   * question_moderation: an admin override to keep a question visible even if
--     its ratings would hide it.
--
-- NOTE: not yet run against the owner's database (see BLOCKERS.md).

grant execute on function public.question_rating_stats() to anon;
grant execute on function public.question_open_reports() to anon;

create table public.question_moderation (
  question_id  text primary key check (question_id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(question_id) <= 80),
  keep_visible boolean not null default false,
  note         text check (note is null or length(note) <= 500),
  updated_by   uuid references auth.users (id) on delete set null,
  updated_at   timestamptz not null default now()
);

comment on table public.question_moderation is
  'Admin overrides: keep_visible stops low ratings from hiding a question.';

alter table public.question_moderation enable row level security;

-- Anyone can read overrides (the app needs them to decide what to show).
create policy "Anyone can read moderation overrides"
  on public.question_moderation
  for select
  to anon, authenticated
  using (true);

-- Only admins can set them.
create policy "Admins can add moderation overrides"
  on public.question_moderation
  for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins can change moderation overrides"
  on public.question_moderation
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

revoke all on public.question_moderation from anon;
grant select on public.question_moderation to anon;
