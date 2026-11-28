-- 0015_restore_for_all.sql
-- Anyone signed in can restore an old version (task 21.5, owner's decision of
-- 28 Nov 2026, changing 16.3). Like Wikipedia, the community undoes vandalism itself.
--
--   * revert_question(p_id, p_version, p_summary) works for any signed-in user, not
--     only admins. A restore saves a NEW version (nothing is lost), credited to the
--     person restoring, with their short summary, and counts towards the same
--     30-saves-an-hour limit as save_question.
--   * Hiding a question stays admin-only (set_question_hidden is unchanged).
--   * restore_available() lets the app see that this migration has run; until it
--     has, the app keeps the Restore button admin-only.
--
-- 0009 isn't edited: its two-argument revert_question is replaced here.
--
-- NOTE: not yet run against the owner's database (see BLOCKERS.md).

drop function public.revert_question(text, integer);

create function public.revert_question(p_id text, p_version integer, p_summary text default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  old_content jsonb;
  next_version integer;
  note text;
begin
  if uid is null then
    raise exception 'You need to be signed in to restore a version';
  end if;
  -- The same hourly limit as save_question: restores are saves too.
  if (select count(*) from public.question_versions v
      where v.editor_id = uid and v.created_at > now() - interval '1 hour') >= 30 then
    raise exception 'Too many saves in the last hour. Please wait a little and try again.';
  end if;

  select v.content into old_content from public.question_versions v
  where v.question_id = p_id and v.version = p_version;
  if old_content is null then
    raise exception 'That version does not exist';
  end if;

  note := coalesce(nullif(trim(p_summary), ''), 'Restored version ' || p_version);
  if length(note) > 300 then
    raise exception 'Keep the summary under 300 characters';
  end if;

  select q.version + 1 into next_version from public.bank_questions q where q.id = p_id for update;
  update public.bank_questions set content = old_content, version = next_version, updated_at = now() where id = p_id;
  insert into public.question_versions (question_id, version, content, editor_id, summary)
  values (p_id, next_version, old_content, uid, note);
  return next_version;
end;
$$;

comment on function public.revert_question(text, integer, text) is
  'Restore an earlier version as a new version, credited to the caller (any signed-in user; rate-limited).';

revoke all on function public.revert_question(text, integer, text) from public, anon;
grant execute on function public.revert_question(text, integer, text) to authenticated;

-- Tells the app that anyone signed in may restore (so it shows the button to everyone).
create or replace function public.restore_available()
returns boolean
language sql
stable
set search_path = ''
as $$
  select true;
$$;

revoke all on function public.restore_available() from public, anon;
grant execute on function public.restore_available() to authenticated;
