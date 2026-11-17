-- profiles_rls_check.sql
-- Checks the sign-up trigger, row level security and role guard from
-- migrations/0001_profiles.sql, acting as signed-in users.
--
-- How to run: paste the whole file into the Supabase SQL Editor and click Run.
-- It creates two temporary test users inside a transaction and ROLLS BACK at
-- the end, so nothing is left behind.
--
-- Result:
--   all checks pass  -> one row: "ALL CHECKS PASSED"
--   a check fails    -> an error whose message starts with "FAIL:"
-- (The SQL Editor shows only the last result that returned rows, so no other
-- statement here returns rows.)

begin;

-- Two temporary users. The sign-up trigger should give each a profile.
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'rls-test-a@example.invalid'),
  ('22222222-2222-2222-2222-222222222222', 'rls-test-b@example.invalid');

do $$
begin
  if (select count(*) from public.profiles
      where id in ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222')
        and role = 'user') <> 2 then
    raise exception 'FAIL: sign-up trigger did not create two profiles with role "user"';
  end if;
end $$;

-- From here on, act as test user A (a normal signed-in user).
-- (set_config with true lasts until the end of the transaction.)
do $$
begin
  perform set_config('request.jwt.claims',
    '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
end $$;
set local role authenticated;

-- A user sees only their own profile.
do $$
begin
  if (select count(*) from public.profiles) <> 1 then
    raise exception 'FAIL: a normal user can see profiles other than their own';
  end if;
end $$;

-- A user can edit their own display name.
do $$
begin
  update public.profiles set display_name = 'Test A'
  where id = '11111111-1111-1111-1111-111111111111';
  if not found then
    raise exception 'FAIL: a user cannot edit their own display name';
  end if;
end $$;

-- A user cannot edit someone else's profile.
do $$
begin
  update public.profiles set display_name = 'changed by A'
  where id = '22222222-2222-2222-2222-222222222222';
  if found then
    raise exception 'FAIL: a normal user edited someone else''s profile';
  end if;
end $$;

-- A user cannot make themselves admin.
do $$
begin
  begin
    update public.profiles set role = 'admin'
    where id = '11111111-1111-1111-1111-111111111111';
    raise exception 'FAIL: a normal user changed their own role';
  exception when others then
    if sqlerrm not like 'Only admins can change roles%' then
      raise;
    end if;
  end;
end $$;

-- A user cannot create or delete profiles (no insert or delete policies).
do $$
begin
  begin
    insert into public.profiles (id) values ('33333333-3333-3333-3333-333333333333');
    raise exception 'FAIL: a normal user inserted a profile';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;

  delete from public.profiles where id = '22222222-2222-2222-2222-222222222222';
  if found then
    raise exception 'FAIL: a normal user deleted a profile';
  end if;
end $$;

-- Back to the owner: promote A to admin (allowed from the SQL editor).
reset role;
update public.profiles set role = 'admin' where id = '11111111-1111-1111-1111-111111111111';

-- Act as A again, now an admin.
set local role authenticated;

-- An admin sees every profile.
do $$
begin
  if (select count(*) from public.profiles
      where id in ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222')) <> 2 then
    raise exception 'FAIL: an admin cannot see other users'' profiles';
  end if;
end $$;

-- An admin can change someone else's role.
do $$
begin
  update public.profiles set role = 'reviewer'
  where id = '22222222-2222-2222-2222-222222222222';
  if not found then
    raise exception 'FAIL: an admin could not change another user''s role';
  end if;
end $$;

reset role;

-- Only reached if every check above passed.
select 'ALL CHECKS PASSED' as result;

-- Undo everything above.
rollback;
