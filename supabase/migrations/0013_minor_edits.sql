-- 0013_minor_edits.sql
-- Minor edits (task 19.1): typo, wording and formatting fixes.
--
--   * A version can be marked minor. Minor edits don't need a summary, and the
--     history shows them as minor.
--   * A minor edit can't add or remove options or change which option is
--     correct (checked here and in the app).
--   * "How others answered" counts answers by option TEXT (0012), so rewording an
--     option would start it again from zero. A minor edit records each reworded
--     option as old text -> new text (option_renames), and the app carries
--     earlier answers through those renames. Normal edits record none, so a
--     reworded option still starts again, as before.
--
-- NOTE: not yet run against the owner's database (see BLOCKERS.md).

alter table public.question_versions
  add column minor boolean not null default false,
  add column option_renames jsonb not null default '[]'::jsonb
    check (jsonb_typeof(option_renames) = 'array' and jsonb_array_length(option_renames) <= 5);

comment on column public.question_versions.minor is 'True for a minor edit (typos, wording, formatting).';
comment on column public.question_versions.option_renames is
  'Minor edits only: options reworded, as [{"from": old text, "to": new text}], so answer counts follow them.';

-- ---------------------------------------------------------------------------
-- save_question, now with p_minor and p_renames. The old four-argument version
-- is dropped so calls with named arguments stay unambiguous; calls without the
-- new arguments behave exactly as before (a normal edit).
-- ---------------------------------------------------------------------------

drop function public.save_question(text, jsonb, text, text);

create function public.save_question(
  p_id text,
  p_content jsonb,
  p_summary text default null,
  p_source text default 'site',
  p_minor boolean default false,
  p_renames jsonb default '[]'::jsonb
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

revoke all on function public.save_question(text, jsonb, text, text, boolean, jsonb) from public, anon;
grant execute on function public.save_question(text, jsonb, text, text, boolean, jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- question_history now also says whether each version was a minor edit.
-- (The return type changes, so the function is dropped and recreated.)
-- ---------------------------------------------------------------------------

drop function public.question_history(text);

create function public.question_history(p_id text)
returns table (version integer, summary text, created_at timestamptz, editor_name text, content jsonb, minor boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select v.version, v.summary, v.created_at,
         coalesce(nullif(trim(p.display_name), ''), 'A user'),
         v.content, v.minor
  from public.question_versions v
  left join public.profiles p on p.id = v.editor_id
  where v.question_id = p_id
  order by v.version desc;
$$;

revoke all on function public.question_history(text) from public, anon;
grant execute on function public.question_history(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Per-option totals, as in answer_choice_counts(), plus the question version
-- that was live when people answered (0 = before the first save on the site,
-- i.e. the question file). First attempts only; totals only, no names.
-- ---------------------------------------------------------------------------

create or replace function public.answer_choice_counts_by_version(p_question_id text)
returns table (chosen_text text, version integer, people integer)
language sql
stable
security definer
set search_path = ''
as $$
  select fa.chosen_text,
         coalesce((select max(v.version) from public.question_versions v
                   where v.question_id = p_question_id and v.created_at <= fa.created_at), 0)::integer,
         count(*)::integer
  from (
    select distinct on (a.user_id) a.chosen_text, a.created_at
    from public.attempts a
    where a.question_id = p_question_id
    order by a.user_id, a.created_at, a.id
  ) as fa
  where fa.chosen_text is not null
  group by 1, 2;
$$;

comment on function public.answer_choice_counts_by_version(text) is
  'How many people chose each option text, by the question version live at the time (first attempts only). Totals only.';

revoke all on function public.answer_choice_counts_by_version(text) from public, anon;
grant execute on function public.answer_choice_counts_by_version(text) to authenticated;

-- The renames recorded by minor edits of one question, oldest first.
create or replace function public.question_option_renames(p_question_id text)
returns table (version integer, renames jsonb)
language sql
stable
security definer
set search_path = ''
as $$
  select v.version, v.option_renames
  from public.question_versions v
  where v.question_id = p_question_id and v.minor and jsonb_array_length(v.option_renames) > 0
  order by v.version;
$$;

revoke all on function public.question_option_renames(text) from public, anon;
grant execute on function public.question_option_renames(text) to authenticated;
