-- 0019_edit_conflicts.sql
-- Stop simultaneous edits overwriting each other (task 22.1).
--
--   * save_question and revert_question take p_base_version: the version the edit
--     (or restore) started from. If a newer version has been saved since, the save
--     is refused with SQLSTATE 'LM409' and a plain message, and nothing changes.
--   * A question from the files that has never been saved on the site counts as
--     version 0.
--   * p_base_version defaults to null, which skips the check, so calls that don't
--     pass it behave exactly as before.
--   * Because a minor edit can now only be saved over the version it started from,
--     its checks (0013) compare with the version the editor actually saw.
--
-- 0013 and 0015 aren't edited: their functions are dropped and recreated here,
-- with the same bodies plus the new check, so named-argument calls stay unambiguous.
--
-- NOTE: not yet run against the owner's database (see BLOCKERS.md).

drop function public.save_question(text, jsonb, text, text, boolean, jsonb);

create function public.save_question(
  p_id text,
  p_content jsonb,
  p_summary text default null,
  p_source text default 'site',
  p_minor boolean default false,
  p_renames jsonb default '[]'::jsonb,
  p_base_version integer default null
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  next_version integer;
  old_content jsonb;
  rename jsonb;
  old_answer_text text;
  new_answer_text text;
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

  p_minor := coalesce(p_minor, false);
  p_renames := coalesce(p_renames, '[]'::jsonb);
  if jsonb_typeof(p_renames) <> 'array' or jsonb_array_length(p_renames) > 5 then
    raise exception 'Invalid option renames';
  end if;
  if not p_minor and jsonb_array_length(p_renames) > 0 then
    raise exception 'Only a minor edit can record option renames';
  end if;

  select q.version + 1, q.content into next_version, old_content
  from public.bank_questions q where q.id = p_id for update;

  -- The row is locked (or absent), so this compares with the version really being replaced.
  if p_base_version is not null and coalesce(next_version - 1, 0) <> p_base_version then
    raise exception using
      errcode = 'LM409',
      message = 'Someone else saved this question after you opened it, so your changes haven''t been saved.';
  end if;

  if p_minor then
    -- Each rename is {"from": text, "to": text}, and "to" must be one of the new options.
    for rename in select * from jsonb_array_elements(p_renames) loop
      if jsonb_typeof(rename->'from') is distinct from 'string' or jsonb_typeof(rename->'to') is distinct from 'string'
         or length(rename->>'from') not between 1 and 1000 or length(rename->>'to') not between 1 and 1000
         or not exists (select 1 from jsonb_each_text(p_content->'options') o where o.value = rename->>'to') then
        raise exception 'Invalid option renames';
      end if;
    end loop;

    -- For a question already in the database, compare with the version being
    -- replaced. (The first edit of a question from the files has nothing to
    -- compare with here; the app checks it against the file.)
    if old_content is not null then
      if (select count(*) from jsonb_object_keys(old_content->'options'))
         <> (select count(*) from jsonb_object_keys(p_content->'options')) then
        raise exception 'A minor edit can''t add or remove options';
      end if;
      if exists (select 1 from jsonb_array_elements(p_renames) r
                 where not exists (select 1 from jsonb_each_text(old_content->'options') o
                                   where o.value = r->>'from')) then
        raise exception 'Invalid option renames';
      end if;
      -- The correct option must be the same one: same text, or reworded by a rename.
      old_answer_text := old_content->'options'->>(old_content->>'answer');
      new_answer_text := p_content->'options'->>(p_content->>'answer');
      if new_answer_text is distinct from old_answer_text
         and not exists (select 1 from jsonb_array_elements(p_renames) r
                         where r->>'from' = old_answer_text and r->>'to' = new_answer_text) then
        raise exception 'A minor edit can''t change the correct answer';
      end if;
    end if;
  end if;

  if next_version is null then
    insert into public.bank_questions (id, content, source, created_by)
    values (p_id, p_content, p_source, uid);
    next_version := 1;
  else
    update public.bank_questions
    set content = p_content, version = next_version, updated_at = now()
    where id = p_id;
  end if;

  insert into public.question_versions (question_id, version, content, editor_id, summary, minor, option_renames)
  values (p_id, next_version, p_content, uid, nullif(trim(p_summary), ''), p_minor, p_renames);

  return next_version;
end;
$$;

revoke all on function public.save_question(text, jsonb, text, text, boolean, jsonb, integer) from public, anon;
grant execute on function public.save_question(text, jsonb, text, text, boolean, jsonb, integer) to authenticated;

-- ---------------------------------------------------------------------------
-- revert_question, now with p_base_version (same rule as save_question).
-- ---------------------------------------------------------------------------

drop function public.revert_question(text, integer, text);

create function public.revert_question(
  p_id text,
  p_version integer,
  p_summary text default null,
  p_base_version integer default null
)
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
  if p_base_version is not null and coalesce(next_version - 1, 0) <> p_base_version then
    raise exception using
      errcode = 'LM409',
      message = 'Someone else saved this question after you opened the history, so nothing has been restored.';
  end if;

  update public.bank_questions set content = old_content, version = next_version, updated_at = now() where id = p_id;
  insert into public.question_versions (question_id, version, content, editor_id, summary)
  values (p_id, next_version, old_content, uid, note);
  return next_version;
end;
$$;

comment on function public.revert_question(text, integer, text, integer) is
  'Restore an earlier version as a new version, credited to the caller (any signed-in user; rate-limited; refused if p_base_version is out of date).';

revoke all on function public.revert_question(text, integer, text, integer) from public, anon;
grant execute on function public.revert_question(text, integer, text, integer) to authenticated;
