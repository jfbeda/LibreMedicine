-- 0021_delete_questions.sql
-- Admins can delete a question, and undo it (task 24.8).
--
--   * A soft delete: the question's id goes into deleted_questions, and the app
--     leaves it out everywhere. Nothing else is removed, so answers, ratings and
--     history are kept, and undoing it (removing the row) brings it all back.
--   * Works the same for questions that exist only as files in questions/: the
--     database doesn't need their content, just the id. `npm run export-questions`
--     then removes a deleted question's file from questions/.
--   * Anyone can read which ids are deleted (the app needs to, and question
--     content is public anyway). Who deleted it and why are admin-only.
--   * Writes only through delete_question() and undelete_question(), admins only.
--   * Once, here: every question in bank_questions whose current content has the
--     tag flag-for-deletion is deleted (the owner tagged some on the live site).
--
-- NOTE: not yet run against the owner's database (see BLOCKERS.md).

create table public.deleted_questions (
  question_id text primary key check (question_id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(question_id) <= 80),
  deleted_by  uuid references auth.users (id) on delete set null,
  reason      text check (reason is null or length(reason) <= 300),
  deleted_at  timestamptz not null default now()
);

comment on table public.deleted_questions is
  'Questions deleted by an admin (soft delete, task 24.8). The app leaves these ids out everywhere.';

alter table public.deleted_questions enable row level security;

create policy "Anyone can see which questions are deleted"
  on public.deleted_questions
  for select
  to anon, authenticated
  using (true);

-- Only the id and time are public; deleted_by and reason are read through deleted_question_list().
revoke all on public.deleted_questions from anon, authenticated;
grant select (question_id, deleted_at) on public.deleted_questions to anon, authenticated;

-- ---------------------------------------------------------------------------
-- delete_question / undelete_question: admins only.
-- ---------------------------------------------------------------------------

create function public.delete_question(p_id text, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can delete questions';
  end if;
  if p_id is null or p_id !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(p_id) > 80 then
    raise exception 'Invalid question id';
  end if;
  if length(trim(coalesce(p_reason, ''))) > 300 then
    raise exception 'Keep the reason under 300 characters';
  end if;
  insert into public.deleted_questions (question_id, deleted_by, reason)
  values (p_id, auth.uid(), nullif(trim(p_reason), ''))
  on conflict (question_id) do nothing;
end;
$$;

revoke all on function public.delete_question(text, text) from public, anon;
grant execute on function public.delete_question(text, text) to authenticated;

create function public.undelete_question(p_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can undo a deletion';
  end if;
  delete from public.deleted_questions where question_id = p_id;
  if not found then
    raise exception 'That question is not deleted';
  end if;
end;
$$;

revoke all on function public.undelete_question(text) from public, anon;
grant execute on function public.undelete_question(text) to authenticated;

-- Deleted questions with who deleted them and why, newest first, for the
-- moderation page (admins only; the name, never an id or email).
create function public.deleted_question_list()
returns table (question_id text, reason text, deleted_at timestamptz, deleted_by_name text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can see who deleted questions';
  end if;
  return query
    select d.question_id, d.reason, d.deleted_at, coalesce(nullif(trim(p.display_name), ''), 'An admin')
    from public.deleted_questions d
    left join public.profiles p on p.id = d.deleted_by
    order by d.deleted_at desc;
end;
$$;

revoke all on function public.deleted_question_list() from public, anon;
grant execute on function public.deleted_question_list() to authenticated;

-- ---------------------------------------------------------------------------
-- Once: delete the questions the owner tagged flag-for-deletion on the site.
-- ---------------------------------------------------------------------------

insert into public.deleted_questions (question_id, reason)
select q.id, 'Tagged flag-for-deletion'
from public.bank_questions q
where jsonb_typeof(q.content->'tags') = 'array' and q.content->'tags' ? 'flag-for-deletion'
on conflict (question_id) do nothing;
