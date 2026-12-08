-- 0024_delete_my_account.sql
-- Self-service account deletion from the Account page (task 28.4). Both app stores
-- require it for apps that let people create an account, and it replaces the
-- "email us to delete" steps in docs/BETA-CHECKLIST.md.
--
--   * delete_my_account() deletes the CALLER's own account and nothing else: it takes
--     no user id, so nobody can delete someone else's account through it.
--   * First, questions the caller created that credit someone by name are changed to
--     "Anonymous", in the live question and in every stored version (and an image
--     credit with that same name). Questions stay: they're CC BY-SA and others build
--     on them.
--   * Then the auth.users row is deleted, and the foreign keys do the rest:
--       cascade:  profiles, attempts, ratings, difficulty_votes, tag_follows, reports
--                 (as reporter), submissions, feedback;
--       set null: bank_questions.created_by, question_versions.editor_id (edits show
--                 as "A user"), and the other "who did this" columns.
--   * The last admin can't delete their own account, so the site is never left
--     without anyone who can moderate.
--
-- NOTE: not yet run against the owner's database (see BLOCKERS.md).

create or replace function public.delete_my_account()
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

  if public.is_admin()
     and (select count(*) from public.profiles p where p.role = 'admin') <= 1 then
    raise exception 'You are the only admin. Make someone else an admin before deleting your account.';
  end if;

  -- The image credit first, while content->>'author' still holds the name to match.
  update public.question_versions v
  set content = jsonb_set(v.content, '{image,author}', '"Anonymous"')
  where v.question_id in (select q.id from public.bank_questions q where q.created_by = uid)
    and v.content ? 'image'
    and v.content #>> '{image,author}' = v.content ->> 'author'
    and v.content ->> 'author' <> 'Anonymous';

  update public.question_versions v
  set content = jsonb_set(v.content, '{author}', '"Anonymous"')
  where v.question_id in (select q.id from public.bank_questions q where q.created_by = uid)
    and coalesce(v.content ->> 'author', '') <> 'Anonymous';

  update public.bank_questions q
  set content = jsonb_set(q.content, '{image,author}', '"Anonymous"')
  where q.created_by = uid
    and q.content ? 'image'
    and q.content #>> '{image,author}' = q.content ->> 'author'
    and q.content ->> 'author' <> 'Anonymous';

  update public.bank_questions q
  set content = jsonb_set(q.content, '{author}', '"Anonymous"')
  where q.created_by = uid
    and coalesce(q.content ->> 'author', '') <> 'Anonymous';

  delete from auth.users u where u.id = uid;
end;
$$;

comment on function public.delete_my_account() is
  'Deletes the signed-in user''s own account; their questions stay, credited to "Anonymous".';

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
