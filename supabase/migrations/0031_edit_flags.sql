-- 0031_edit_flags.sql
-- Flag an edit as vandalism (task 39.9), so admins can find bad edits quickly.
--
--   * Anyone signed in can flag a version in a question's history, once per version,
--     through flag_edit(). 10 flags an hour per person; suspended accounts can't flag
--     (0025's trigger).
--   * Nobody reads the table directly. Admins see flagged versions, with how many
--     people flagged them, through flagged_edits(), and clear them with
--     clear_edit_flags() (after restoring an earlier version, or if the edit was fine).
--   * The flagger is stored so each person counts once, but never shown.
--   * Deleting an account deletes its flags.
--
-- Run after 0030.

create table public.edit_flags (
  question_id text not null references public.bank_questions (id) on delete cascade,
  version     integer not null,
  user_id     uuid not null references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (question_id, version, user_id)
);

comment on table public.edit_flags is
  'Versions flagged as vandalism. Written by flag_edit(); read by admins through flagged_edits().';

create index edit_flags_user_recent on public.edit_flags (user_id, created_at);

alter table public.edit_flags enable row level security;
revoke all on public.edit_flags from anon, authenticated;

create trigger edit_flags_refuse_suspended before insert on public.edit_flags
  for each row execute function public.refuse_suspended_writes();

-- ---------------------------------------------------------------------------
-- Flag a version as vandalism. Flagging the same version again does nothing.
-- ---------------------------------------------------------------------------

create or replace function public.flag_edit(p_question_id text, p_version integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Please log in again.';
  end if;
  if not exists (
    select 1 from public.question_versions v where v.question_id = p_question_id and v.version = p_version
  ) then
    raise exception 'That version doesn''t exist.';
  end if;
  if exists (
    select 1 from public.edit_flags f
    where f.question_id = p_question_id and f.version = p_version and f.user_id = uid
  ) then
    return;
  end if;
  if (select count(*) from public.edit_flags f
      where f.user_id = uid and f.created_at > now() - interval '1 hour') >= 10 then
    raise exception 'You''ve flagged a lot of edits in the last hour. Please wait a little and try again.';
  end if;
  insert into public.edit_flags (question_id, version, user_id) values (p_question_id, p_version, uid);
end;
$$;

revoke all on function public.flag_edit(text, integer) from public, anon;
grant execute on function public.flag_edit(text, integer) to authenticated;

-- ---------------------------------------------------------------------------
-- Which versions the caller has flagged on one question, so the history page can say so.
-- ---------------------------------------------------------------------------

create or replace function public.my_edit_flags(p_question_id text)
returns setof integer
language sql
stable
security definer
set search_path = ''
as $$
  select f.version from public.edit_flags f
  where f.question_id = p_question_id and f.user_id = auth.uid();
$$;

revoke all on function public.my_edit_flags(text) from public, anon;
grant execute on function public.my_edit_flags(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Admins: flagged versions, most flagged first, with the edit's details.
-- ---------------------------------------------------------------------------

create or replace function public.flagged_edits()
returns table (
  question_id text,
  version integer,
  flags bigint,
  last_flagged_at timestamptz,
  editor_name text,
  summary text,
  edited_at timestamptz,
  current_version integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can see flagged edits.';
  end if;
  return query
    select f.question_id, f.version, count(*), max(f.created_at),
           coalesce(nullif(btrim(p.display_name), ''), 'A user'),
           v.summary, v.created_at, q.version
    from public.edit_flags f
    join public.question_versions v on v.question_id = f.question_id and v.version = f.version
    join public.bank_questions q on q.id = f.question_id
    left join public.profiles p on p.id = v.editor_id
    group by f.question_id, f.version, p.display_name, v.summary, v.created_at, q.version
    order by count(*) desc, max(f.created_at) desc;
end;
$$;

revoke all on function public.flagged_edits() from public, anon;
grant execute on function public.flagged_edits() to authenticated;

-- ---------------------------------------------------------------------------
-- Admins: clear the flags on a version (dealt with, or the edit was fine).
-- ---------------------------------------------------------------------------

create or replace function public.clear_edit_flags(p_question_id text, p_version integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can clear flags.';
  end if;
  delete from public.edit_flags f where f.question_id = p_question_id and f.version = p_version;
end;
$$;

revoke all on function public.clear_edit_flags(text, integer) from public, anon;
grant execute on function public.clear_edit_flags(text, integer) to authenticated;
