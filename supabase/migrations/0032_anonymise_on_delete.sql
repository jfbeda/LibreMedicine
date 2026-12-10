-- 0032_anonymise_on_delete.sql
-- Credits become "Anonymous" however an account is deleted (task 39.10).
--
-- 0024 changed the credits inside delete_my_account(), so an account deleted from
-- the Supabase dashboard (Authentication, Users) kept its name on its questions
-- unless the owner first ran the SQL in docs/BETA-CHECKLIST.md. Now a BEFORE DELETE
-- trigger on auth.users does it, so every way of deleting an account behaves the same:
--
--   * Questions the person created (bank_questions.created_by) that credit someone
--     by name are changed to "Anonymous", in the live question and in every stored
--     version, together with an image credit carrying that same name. Questions stay:
--     they're CC BY-SA and others build on them.
--   * It has to run BEFORE the delete, while created_by still holds the user id (the
--     foreign key sets it to null afterwards).
--   * delete_my_account() keeps its checks (signed in, not the last admin) and now
--     only deletes the row; the trigger does the anonymising.
--
-- NOTE: not yet run against the owner's database (see BLOCKERS.md).

create or replace function public.anonymise_credits_of_deleted_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := old.id;
begin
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

  return old;
end;
$$;

comment on function public.anonymise_credits_of_deleted_user() is
  'Trigger: before an account is deleted, credits on the questions it created become "Anonymous".';

-- Only the trigger calls it.
revoke all on function public.anonymise_credits_of_deleted_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_deleted on auth.users;
create trigger on_auth_user_deleted
  before delete on auth.users
  for each row execute function public.anonymise_credits_of_deleted_user();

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

  -- on_auth_user_deleted changes the credits to "Anonymous"; the foreign keys do the rest.
  delete from auth.users u where u.id = uid;
end;
$$;

comment on function public.delete_my_account() is
  'Deletes the signed-in user''s own account; their questions stay, credited to "Anonymous".';

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
