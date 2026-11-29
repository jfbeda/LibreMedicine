-- 0020_restore_renames.sql
-- Restoring a version also moves the answer counts back (task 22.2).
--
--   * A minor edit records the options it reworded (0013), so earlier answers follow
--     them. Restoring the version from before that edit recorded nothing, so answers
--     given in between stayed with the edited wording and dropped out of the bars.
--   * revert_question now takes p_renames: the reverse renames the app works out
--     ("now -> restored", restoreRenames in web/lib/questions/distribution.ts). Each
--     "from" must be an option of the version being replaced and each "to" an option
--     of the restored version, and both must have the same number of options.
--   * question_option_renames returns every version with renames, restores included,
--     not only minor edits.
--
-- 0019 isn't edited: its revert_question is dropped and recreated with the same body
-- plus the renames. Defaults keep calls without p_renames working as before.
--
-- NOTE: not yet run against the owner's database (see BLOCKERS.md).

drop function public.revert_question(text, integer, text, integer);

create function public.revert_question(
  p_id text,
  p_version integer,
  p_summary text default null,
  p_base_version integer default null,
  p_renames jsonb default '[]'::jsonb
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  old_content jsonb;
  live_content jsonb;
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

  select q.version + 1, q.content into next_version, live_content
  from public.bank_questions q where q.id = p_id for update;
  if p_base_version is not null and coalesce(next_version - 1, 0) <> p_base_version then
    raise exception using
      errcode = 'LM409',
      message = 'Someone else saved this question after you opened the history, so nothing has been restored.';
  end if;

  -- Renames go from the live wording to the restored wording, option for option.
  p_renames := coalesce(p_renames, '[]'::jsonb);
  if jsonb_typeof(p_renames) <> 'array' or jsonb_array_length(p_renames) > 5 then
    raise exception 'Invalid option renames';
  end if;
  if jsonb_array_length(p_renames) > 0 then
    if (select count(*) from jsonb_object_keys(live_content->'options'))
       <> (select count(*) from jsonb_object_keys(old_content->'options')) then
      raise exception 'Invalid option renames';
    end if;
    if exists (
      select 1 from jsonb_array_elements(p_renames) r
      where jsonb_typeof(r->'from') is distinct from 'string' or jsonb_typeof(r->'to') is distinct from 'string'
         or not exists (select 1 from jsonb_each_text(live_content->'options') o where o.value = r->>'from')
         or not exists (select 1 from jsonb_each_text(old_content->'options') o where o.value = r->>'to')
    ) then
      raise exception 'Invalid option renames';
    end if;
  end if;

  update public.bank_questions set content = old_content, version = next_version, updated_at = now() where id = p_id;
  insert into public.question_versions (question_id, version, content, editor_id, summary, option_renames)
  values (p_id, next_version, old_content, uid, note, p_renames);
  return next_version;
end;
$$;

comment on function public.revert_question(text, integer, text, integer, jsonb) is
  'Restore an earlier version as a new version, credited to the caller (any signed-in user; rate-limited; refused if p_base_version is out of date). p_renames carries answer counts back to the restored wording.';

revoke all on function public.revert_question(text, integer, text, integer, jsonb) from public, anon;
grant execute on function public.revert_question(text, integer, text, integer, jsonb) to authenticated;

-- Renames recorded by minor edits and restores of one question, oldest first.
create or replace function public.question_option_renames(p_question_id text)
returns table (version integer, renames jsonb)
language sql
stable
security definer
set search_path = ''
as $$
  select v.version, v.option_renames
  from public.question_versions v
  where v.question_id = p_question_id and jsonb_array_length(v.option_renames) > 0
  order by v.version;
$$;
