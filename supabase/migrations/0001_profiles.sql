-- 0001_profiles.sql
-- One profile row per signed-up user, holding their LibreMedicine role.
--
-- Roles:
--   user         default for every new account
--   contributor  has had at least one question accepted
--   reviewer     can approve questions
--   admin        can change other people's roles
--
-- NOTE: run on the owner's Supabase project on 17 Nov 2026; signed-in checks pending (see BLOCKERS.md).

-- ---------------------------------------------------------------------------
-- Role type and table
-- ---------------------------------------------------------------------------

create type public.user_role as enum ('user', 'contributor', 'reviewer', 'admin');

create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  role         public.user_role not null default 'user',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

comment on table public.profiles is
  'One row per user (same id as auth.users). Holds the user''s role.';

-- ---------------------------------------------------------------------------
-- Helper: is the person making this request an admin?
-- SECURITY DEFINER so it can read profiles without being blocked by the
-- row level security policies below (which would otherwise call it again
-- and loop forever).
-- ---------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- ---------------------------------------------------------------------------
-- Create a profile automatically when someone signs up.
-- SECURITY DEFINER so it can insert even though users have no insert policy.
-- Google sign-ups provide a name in the user metadata; email sign-ups may not.
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Guard the role column, and keep updated_at current.
-- Row level security decides WHICH ROWS someone may update; it cannot limit
-- WHICH COLUMNS. This trigger blocks role changes unless the person is an
-- admin. It is SECURITY INVOKER (the default) so current_user is the real
-- caller: signed-in app users are 'authenticated'. The project owner working
-- in the Supabase SQL editor (to create the first admin) is not, so is allowed.
-- ---------------------------------------------------------------------------

create or replace function public.guard_profile_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role is distinct from old.role
     and current_user in ('authenticated', 'anon')
     and not public.is_admin() then
    raise exception 'Only admins can change roles';
  end if;

  if new.id is distinct from old.id then
    raise exception 'A profile id cannot be changed';
  end if;

  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_guard_update
  before update on public.profiles
  for each row execute function public.guard_profile_update();

-- ---------------------------------------------------------------------------
-- Row level security
-- With RLS on, nothing is allowed unless a policy below allows it.
-- There are deliberately NO insert or delete policies: profiles are only
-- created by the sign-up trigger and removed when the auth user is deleted.
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;

-- Signed-in users can see their own profile, and nobody else's.
create policy "Users can read their own profile"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

-- Admins can see every profile, so they can find people to promote.
create policy "Admins can read all profiles"
  on public.profiles
  for select
  to authenticated
  using (public.is_admin());

-- Signed-in users can edit their own profile (for example their display
-- name). They cannot change their own role: the guard trigger above blocks it.
create policy "Users can update their own profile"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Admins can edit any profile, which is how roles are changed.
create policy "Admins can update any profile"
  on public.profiles
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());
