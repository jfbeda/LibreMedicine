-- 0027_unique_usernames.sql
-- Usernames are unique, ignoring capitals (task 33.6). Until now two accounts
-- could share a username, so someone could sign up as an existing person (the
-- owner tested it with the admin account's name).
--
--   * Existing clashes: the account created first keeps the name; later accounts
--     with the same name (ignoring capitals and spaces at the ends) go back to no
--     username, and the site asks them to choose one. Credits already on questions
--     are copied text, so they don't change; edit history shows "A user" for
--     those accounts until they choose a new name.
--   * A unique index on lower(display_name). Empty names are stored as null.
--   * username_available(name): the sign-up form and Account page ask it before
--     saving, so people see "That username is already taken." It only says yes or
--     no for one name at a time; it never lists usernames.
--   * handle_new_user (sign-up): a taken name (from the form, or from a Google
--     name) is skipped rather than failing the sign-up; the person is asked to
--     choose a username afterwards, as when none was given.
--
-- Safe to run more than once. Run after 0026.

-- ---------------------------------------------------------------------------
-- Tidy and de-duplicate existing names. The clean-up runs as the SQL Editor's
-- owner role, so the profile guards from 0001 and 0025 (which only act on
-- 'authenticated' and 'anon') don't get in the way.
-- ---------------------------------------------------------------------------

update public.profiles
   set display_name = nullif(btrim(regexp_replace(display_name, '\s+', ' ', 'g')), '')
 where display_name is distinct from nullif(btrim(regexp_replace(display_name, '\s+', ' ', 'g')), '');

with ranked as (
  select id,
         row_number() over (partition by lower(display_name) order by created_at, id) as n
    from public.profiles
   where display_name is not null
)
update public.profiles p
   set display_name = null
  from ranked r
 where p.id = r.id
   and r.n > 1;

create unique index if not exists profiles_display_name_unique
  on public.profiles (lower(display_name));

-- ---------------------------------------------------------------------------
-- Is this username free? For the sign-up form (logged out) and the Account page.
-- A signed-in person's own current name counts as free, so saving it again works.
-- ---------------------------------------------------------------------------

create or replace function public.username_available(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (
    select 1
      from public.profiles
     where lower(display_name) = lower(btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')))
       and id is distinct from auth.uid()
  );
$$;

revoke all on function public.username_available(text) from public;
grant execute on function public.username_available(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Sign-up: as in 0022, but a taken name is skipped instead of failing.
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  chosen text := btrim(regexp_replace(coalesce(new.raw_user_meta_data ->> 'username', ''), '\s+', ' ', 'g'));
  fallback text := btrim(regexp_replace(
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), '\s+', ' ', 'g'));
begin
  if char_length(chosen) < 2 or char_length(chosen) > 40 or lower(chosen) = 'anonymous' then
    chosen := '';
  end if;
  if chosen = '' then
    chosen := fallback;
  end if;
  if chosen = '' or exists (select 1 from public.profiles where lower(display_name) = lower(chosen)) then
    chosen := null;
  end if;

  begin
    insert into public.profiles (id, display_name) values (new.id, chosen);
  exception when unique_violation then
    -- Two sign-ups chose the same name at the same moment: this one starts without.
    insert into public.profiles (id, display_name) values (new.id, null);
  end;
  return new;
end;
$$;
