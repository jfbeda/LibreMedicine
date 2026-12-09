-- 0025_suspend_users.sql
-- Admins can suspend abusive users (task 32.4). Apple's rules for apps with user
-- content ask for a way to block abusive users.
--
--   * profiles.suspended_at: null for everyone in good standing. Only
--     set_user_suspended() changes it (admins only; never an admin, never yourself).
--   * A suspended account can't add or change anything other people see or that
--     feeds the rankings: questions, edits and restores (question_versions), tag
--     descriptions, ratings, difficulty votes, error reports, feedback, image
--     uploads, and its username. A trigger on each table refuses the write, so it
--     works for direct inserts and for the SECURITY DEFINER functions alike.
--   * It can still sign in, practise (attempts), follow tags, see its own data and
--     delete its account (delete_my_account only updates and deletes rows).
--   * Refusals use SQLSTATE 'LMSUS' so the site can explain them.
--
-- NOTE: not yet run against the owner's database (see BLOCKERS.md). Run after 0024.

alter table public.profiles add column suspended_at timestamptz;

comment on column public.profiles.suspended_at is
  'When an admin suspended this account (null: not suspended). Changed only by set_user_suspended().';

-- ---------------------------------------------------------------------------
-- Is the person making this request suspended? SECURITY DEFINER so it can read
-- their profile from anywhere (as is_admin does). It takes no user id, so it
-- can't be used to find out whether someone else is suspended.
-- ---------------------------------------------------------------------------

create or replace function public.is_suspended()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and suspended_at is not null
  );
$$;

revoke all on function public.is_suspended() from public;
grant execute on function public.is_suspended() to authenticated, anon;

-- ---------------------------------------------------------------------------
-- Refuse writes from a suspended account. SECURITY INVOKER: auth.uid() is the
-- signed-in caller even inside SECURITY DEFINER functions. Writes with no
-- signed-in user (the sign-up trigger, the SQL Editor, logged-out feedback)
-- are not affected.
-- ---------------------------------------------------------------------------

create or replace function public.refuse_suspended_writes()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.is_suspended() then
    raise exception 'This account is suspended.' using errcode = 'LMSUS';
  end if;
  return new;
end;
$$;

create trigger bank_questions_refuse_suspended before insert on public.bank_questions
  for each row execute function public.refuse_suspended_writes();
create trigger question_versions_refuse_suspended before insert on public.question_versions
  for each row execute function public.refuse_suspended_writes();
create trigger tag_descriptions_refuse_suspended before insert or update on public.tag_descriptions
  for each row execute function public.refuse_suspended_writes();
create trigger tag_description_versions_refuse_suspended before insert on public.tag_description_versions
  for each row execute function public.refuse_suspended_writes();
create trigger ratings_refuse_suspended before insert or update on public.ratings
  for each row execute function public.refuse_suspended_writes();
create trigger difficulty_votes_refuse_suspended before insert or update on public.difficulty_votes
  for each row execute function public.refuse_suspended_writes();
create trigger reports_refuse_suspended before insert on public.reports
  for each row execute function public.refuse_suspended_writes();
create trigger feedback_refuse_suspended before insert on public.feedback
  for each row execute function public.refuse_suspended_writes();
create trigger submissions_refuse_suspended before insert or update on public.submissions
  for each row execute function public.refuse_suspended_writes();

-- Image uploads: a restrictive policy (it must pass as well as the "own folder" one).
create policy "Suspended users can't upload question images"
  on storage.objects
  as restrictive
  for insert
  to authenticated
  with check (bucket_id <> 'question-images' or not public.is_suspended());

-- ---------------------------------------------------------------------------
-- Profiles: nobody signed in changes suspended_at directly (only through the
-- function below, which runs as its owner), and a suspended person can't change
-- their username, and nobody suspended is an admin. SECURITY INVOKER, so current_user is the real caller, as in
-- guard_profile_update (0001).
-- ---------------------------------------------------------------------------

create or replace function public.guard_profile_suspension()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('authenticated', 'anon') then
    if new.suspended_at is distinct from old.suspended_at then
      raise exception 'Use set_user_suspended to suspend or unsuspend someone';
    end if;
    if old.suspended_at is not null
       and new.display_name is distinct from old.display_name
       and not public.is_admin() then
      raise exception 'This account is suspended.' using errcode = 'LMSUS';
    end if;
  end if;
  if new.role = 'admin' and new.suspended_at is not null then
    raise exception 'A suspended account can''t be an admin. Unsuspend them first.';
  end if;
  return new;
end;
$$;

create trigger profiles_guard_suspension
  before update on public.profiles
  for each row execute function public.guard_profile_suspension();

-- ---------------------------------------------------------------------------
-- Suspend or unsuspend someone (admins only).
-- ---------------------------------------------------------------------------

create or replace function public.set_user_suspended(p_user uuid, p_suspended boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_role public.user_role;
begin
  if not public.is_admin() then
    raise exception 'Only admins can suspend people.';
  end if;
  if p_user = auth.uid() then
    raise exception 'You can''t suspend yourself.';
  end if;

  select role into target_role from public.profiles where id = p_user;
  if not found then
    raise exception 'That person wasn''t found.';
  end if;
  if p_suspended and target_role = 'admin' then
    raise exception 'Admins can''t be suspended. Change their role first.';
  end if;

  update public.profiles
  set suspended_at = case when p_suspended then coalesce(suspended_at, now()) else null end
  where id = p_user;
end;
$$;

comment on function public.set_user_suspended(uuid, boolean) is
  'Admins suspend (true) or unsuspend (false) a user. A suspended user can''t add or change public content.';

revoke all on function public.set_user_suspended(uuid, boolean) from public, anon;
grant execute on function public.set_user_suspended(uuid, boolean) to authenticated;
