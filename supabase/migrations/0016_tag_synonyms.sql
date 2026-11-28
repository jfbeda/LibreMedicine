-- 0016_tag_synonyms.sql
-- Tag synonyms and merging (task 20.6). As tags grow, duplicates appear
-- ("af" and "atrial-fibrillation"). Admins merge one tag into another:
--
--   tag_synonyms   from_tag -> to_tag. Anyone can read it, so the editor can turn a
--                  typed synonym into its main tag. Written only by merge_tag().
--   merge_tag()    admin-only. Records the synonym, re-points older synonyms that led
--                  to the merged tag, and saves a new version of every affected
--                  question with the tag replaced (summary "Merged tag x into y").
--                  Questions only in the files (no database row yet) can't be read
--                  here, so the app passes them in, already rewritten; they get their
--                  first database version, as an edit on the site would.
--                  Not counted against the 30-saves-an-hour limit.
--
-- Question files in questions/ change only when `npm run export-questions` runs.
--
-- NOTE: not yet run against the owner's database (see BLOCKERS.md).

create table public.tag_synonyms (
  from_tag   text primary key check (from_tag ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(from_tag) <= 35),
  to_tag     text not null check (to_tag ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(to_tag) <= 35),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  check (from_tag <> to_tag)
);

comment on table public.tag_synonyms is 'Merged tags: a tag typed as from_tag is saved as to_tag (task 20.6).';

alter table public.tag_synonyms enable row level security;

create policy "Anyone can read tag synonyms"
  on public.tag_synonyms
  for select
  to anon, authenticated
  using (true);

revoke all on public.tag_synonyms from anon, authenticated;
grant select (from_tag, to_tag, created_at) on public.tag_synonyms to anon, authenticated;

-- The question's tags with p_from replaced by p_to, keeping order and removing duplicates.
create or replace function public.replace_tag(p_tags jsonb, p_from text, p_to text)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select coalesce(jsonb_agg(t order by first_pos), '[]'::jsonb)
  from (
    select t, min(pos) as first_pos
    from (
      select case when e.value = p_from then p_to else e.value end as t, e.pos
      from jsonb_array_elements_text(p_tags) with ordinality as e(value, pos)
    ) as replaced
    group by t
  ) as deduped;
$$;

create or replace function public.merge_tag(p_from text, p_to text, p_file_questions jsonb default '[]'::jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  note text;
  changed integer := 0;
  q record;
  fq jsonb;
begin
  if not public.is_admin() then
    raise exception 'Only admins can merge tags';
  end if;
  if p_from !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or p_to !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
     or length(p_from) > 35 or length(p_to) > 35 or p_from = p_to then
    raise exception 'Give two different tags in lower-case kebab-case';
  end if;
  if p_from = 'needs-reference' or p_to = 'needs-reference' then
    raise exception 'needs-reference is set automatically and can''t be merged';
  end if;
  if exists (select 1 from public.tag_synonyms s where s.from_tag = p_to) then
    raise exception 'The tag to keep is itself merged into another tag';
  end if;
  if jsonb_typeof(p_file_questions) <> 'array' then
    raise exception 'Invalid file questions';
  end if;
  note := 'Merged tag ' || p_from || ' into ' || p_to;

  insert into public.tag_synonyms (from_tag, to_tag, created_by)
  values (p_from, p_to, uid)
  on conflict (from_tag) do update set to_tag = excluded.to_tag, created_by = excluded.created_by, created_at = now();
  -- Older synonyms that led to the merged tag now lead to the kept one.
  update public.tag_synonyms set to_tag = p_to where to_tag = p_from;

  -- Questions already in the database (including hidden ones): a new version each.
  for q in select b.id, b.content, b.version from public.bank_questions b
           where b.content->'tags' ? p_from for update loop
    update public.bank_questions
    set content = jsonb_set(q.content, '{tags}', public.replace_tag(q.content->'tags', p_from, p_to)),
        version = q.version + 1, updated_at = now()
    where id = q.id;
    insert into public.question_versions (question_id, version, content, editor_id, summary)
    select q.id, q.version + 1, b.content, uid, note from public.bank_questions b where b.id = q.id;
    changed := changed + 1;
  end loop;

  -- Questions only in the files: their first database version, already rewritten by the app.
  for fq in select * from jsonb_array_elements(p_file_questions) loop
    if jsonb_typeof(fq) <> 'object' or (fq->>'id') !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
       or not (fq->'tags' ? p_to) or fq->'tags' ? p_from then
      raise exception 'Invalid file question for this merge';
    end if;
    if not exists (select 1 from public.bank_questions b where b.id = fq->>'id') then
      insert into public.bank_questions (id, content, source, created_by) values (fq->>'id', fq, 'file', uid);
      insert into public.question_versions (question_id, version, content, editor_id, summary)
      values (fq->>'id', 1, fq, uid, note);
      changed := changed + 1;
    end if;
  end loop;

  return changed;
end;
$$;

comment on function public.merge_tag(text, text, jsonb) is
  'Admins merge one tag into another: records the synonym and saves a new version of every affected question.';

revoke all on function public.merge_tag(text, text, jsonb) from public, anon;
grant execute on function public.merge_tag(text, text, jsonb) to authenticated;
