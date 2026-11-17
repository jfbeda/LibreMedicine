-- 0009_open_bank.sql
-- The open bank (tasks 16.2 and 16.3): questions go straight into the bank and
-- anyone signed in can edit any question, with full history.
--
--   bank_questions     the live version of every question written or edited on
--                      the site. Rows here take priority over the file with the
--                      same id in questions/ (so seed questions can be edited too).
--   question_versions  every saved version: who saved it, when, and a summary.
--
-- Questions are public (CC BY-SA), so anyone may read them. Writing happens
-- only through save_question(), which checks the caller is signed in, applies a
-- rate limit and records the version. Who wrote or edited a question is never
-- exposed directly: history comes from question_history(), which shows names
-- only, and anonymous authors stay anonymous.
--
-- Existing submissions (from the earlier review model) are copied in as live
-- questions.
--
-- NOTE: not yet run against the owner's database (see BLOCKERS.md).

create table public.bank_questions (
  id          text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(id) <= 80),
  content     jsonb not null,
  source      text not null check (source in ('site', 'file')),
  created_by  uuid references auth.users (id) on delete set null,
  hidden      boolean not null default false,
  version     integer not null default 1,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.bank_questions is
  'Live question content written or edited on the site. Takes priority over questions/<id>.md.';

create table public.question_versions (
  id          bigint generated always as identity primary key,
  question_id text not null references public.bank_questions (id) on delete cascade,
  version     integer not null,
  content     jsonb not null,
  editor_id   uuid references auth.users (id) on delete set null,
  summary     text check (summary is null or length(summary) <= 300),
  created_at  timestamptz not null default now(),
  unique (question_id, version)
);

comment on table public.question_versions is 'Every saved version of every question edited on the site.';

create index question_versions_editor_idx on public.question_versions (editor_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Reading: everyone can read questions; only selected columns (never
-- created_by). Versions are read through question_history() (admins can read
-- the table directly).
-- ---------------------------------------------------------------------------

alter table public.bank_questions enable row level security;
alter table public.question_versions enable row level security;

-- Anyone can read every row, including the "hidden" flag. The app leaves hidden
-- questions out. (If hidden rows were invisible, an edited seed question that an
-- admin hid would fall back to its original file and reappear.)
create policy "Anyone can read questions"
  on public.bank_questions
  for select
  to anon, authenticated
  using (true);

revoke all on public.bank_questions from anon, authenticated;
grant select (id, content, source, hidden, version, created_at, updated_at) on public.bank_questions to anon, authenticated;

-- Only admins read raw versions (they include editor ids).
create policy "Admins can read versions"
  on public.question_versions
  for select
  to authenticated
  using (public.is_admin());

revoke all on public.question_versions from anon, authenticated;
grant select on public.question_versions to authenticated;

-- There are no insert/update/delete policies: all writes go through the functions below.

-- ---------------------------------------------------------------------------
-- save_question: create or edit a question, recording a new version.
-- Rate limit: 30 saves per person per hour. Content is checked against the
-- JSON Schema by the app before calling; the app also re-checks every row it
-- reads, so malformed content can never be shown.
-- ---------------------------------------------------------------------------

create or replace function public.save_question(
  p_id text,
  p_content jsonb,
  p_summary text default null,
  p_source text default 'site'
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  next_version integer;
begin
  if uid is null then
    raise exception 'You need to be signed in to save a question';
  end if;
  if p_source not in ('site', 'file') then
    raise exception 'Invalid source';
  end if;
  if jsonb_typeof(p_content) <> 'object' or p_content->>'id' is distinct from p_id then
    raise exception 'The question content must be an object whose id matches';
  end if;
  if (select count(*) from public.question_versions v
      where v.editor_id = uid and v.created_at > now() - interval '1 hour') >= 30 then
    raise exception 'Too many saves in the last hour. Please wait a little and try again.';
  end if;

  select q.version + 1 into next_version from public.bank_questions q where q.id = p_id for update;

  if next_version is null then
    insert into public.bank_questions (id, content, source, created_by)
    values (p_id, p_content, p_source, uid);
    next_version := 1;
  else
    update public.bank_questions
    set content = p_content, version = next_version, updated_at = now()
    where id = p_id;
  end if;

  insert into public.question_versions (question_id, version, content, editor_id, summary)
  values (p_id, next_version, p_content, uid, nullif(trim(p_summary), ''));

  return next_version;
end;
$$;

revoke all on function public.save_question(text, jsonb, text, text) from public, anon;
grant execute on function public.save_question(text, jsonb, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- question_history: versions of one question, newest first, with the editor's
-- display name (or "A user" if they haven't set one). No ids or emails.
-- ---------------------------------------------------------------------------

create or replace function public.question_history(p_id text)
returns table (version integer, summary text, created_at timestamptz, editor_name text, content jsonb)
language sql
stable
security definer
set search_path = ''
as $$
  select v.version, v.summary, v.created_at,
         coalesce(nullif(trim(p.display_name), ''), 'A user'),
         v.content
  from public.question_versions v
  left join public.profiles p on p.id = v.editor_id
  where v.question_id = p_id
  order by v.version desc;
$$;

revoke all on function public.question_history(text) from public, anon;
grant execute on function public.question_history(text) to authenticated;

-- ---------------------------------------------------------------------------
-- my_questions: questions the caller created (for the "My questions" page).
-- ---------------------------------------------------------------------------

create or replace function public.my_questions()
returns table (id text, content jsonb, version integer, hidden boolean, created_at timestamptz, updated_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select q.id, q.content, q.version, q.hidden, q.created_at, q.updated_at
  from public.bank_questions q
  where q.created_by = auth.uid() and q.source = 'site'
  order by q.created_at desc;
$$;

revoke all on function public.my_questions() from public, anon;
grant execute on function public.my_questions() to authenticated;

-- ---------------------------------------------------------------------------
-- Admin tools: revert to an earlier version (saved as a new version), and
-- hide or show a question.
-- ---------------------------------------------------------------------------

create or replace function public.revert_question(p_id text, p_version integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_content jsonb;
  next_version integer;
begin
  if not public.is_admin() then
    raise exception 'Only admins can revert questions';
  end if;
  select v.content into old_content from public.question_versions v
  where v.question_id = p_id and v.version = p_version;
  if old_content is null then
    raise exception 'That version does not exist';
  end if;

  select q.version + 1 into next_version from public.bank_questions q where q.id = p_id for update;
  update public.bank_questions set content = old_content, version = next_version, updated_at = now() where id = p_id;
  insert into public.question_versions (question_id, version, content, editor_id, summary)
  values (p_id, next_version, old_content, auth.uid(), 'Reverted to version ' || p_version);
  return next_version;
end;
$$;

revoke all on function public.revert_question(text, integer) from public, anon;
grant execute on function public.revert_question(text, integer) to authenticated;

create or replace function public.set_question_hidden(p_id text, p_hidden boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can hide or show questions';
  end if;
  update public.bank_questions set hidden = p_hidden, updated_at = now() where id = p_id;
  if not found then
    raise exception 'That question is not in the database';
  end if;
end;
$$;

revoke all on function public.set_question_hidden(text, boolean) from public, anon;
grant execute on function public.set_question_hidden(text, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- Copy existing submissions in as live questions (from the earlier review model).
-- The review-only fields are dropped from their content.
-- ---------------------------------------------------------------------------

insert into public.bank_questions (id, content, source, created_by, created_at, updated_at)
select s.question_id, s.content - 'status' - 'last_reviewed', 'site', s.author_id, s.created_at, s.updated_at
from public.submissions s
where s.status <> 'rejected'
on conflict (id) do nothing;

insert into public.question_versions (question_id, version, content, editor_id, summary, created_at)
select q.id, 1, q.content, q.created_by, 'Written on the site', q.created_at
from public.bank_questions q
on conflict (question_id, version) do nothing;
