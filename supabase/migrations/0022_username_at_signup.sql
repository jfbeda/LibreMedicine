-- 0022_username_at_signup.sql
-- The username chosen on the sign-up form lands on the profile (task 26.1).
--
--   * With email confirmation there's no session at sign-up, so the app can't
--     write the profile itself. It sends the username as user metadata
--     (options.data.username) and this trigger copies it into
--     profiles.display_name.
--   * The app checks the username first (web/lib/auth/username.ts). Metadata can
--     also be sent straight to the auth API, so the trigger tidies it again
--     (trims, squeezes spaces) and ignores it if it's under 2 or over 40
--     characters, or "Anonymous". It then falls back to the Google name, as
--     before. People can already set any display name on their own profile, so
--     this is no weaker than the Account page.
--   * Usernames aren't unique, so there's nothing here that can clash. Nothing in
--     this function raises, so it can't block a sign-up.
--
-- NOTE: not yet run against the owner's database (see BLOCKERS.md).

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  chosen text := btrim(regexp_replace(coalesce(new.raw_user_meta_data ->> 'username', ''), '\s+', ' ', 'g'));
begin
  if char_length(chosen) < 2 or char_length(chosen) > 40 or lower(chosen) = 'anonymous' then
    chosen := null;
  end if;

  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(chosen, new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name')
  );
  return new;
end;
$$;
