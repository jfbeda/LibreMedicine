-- 0034_no_email_signups.sql
-- A limit on sign-ups without an email (task 39.13).
--
-- Accounts made without an email cost nothing and send no confirmation email, so
-- Supabase's own email rate limit doesn't slow them down. The site's server (with
-- the service role key) asks claim_no_email_signup() before creating one:
--
--   * at most 3 an hour from one network address, and 30 an hour across the site;
--   * the address is stored only as a keyed hash (HMAC-SHA256 with a server secret),
--     never as the address itself, and every row is deleted after a day.
--
-- Only the service role can use the table or the function: no grants to anon or
-- authenticated, and RLS on with no policies.
--
-- NOTE: not yet run against the owner's database (see BLOCKERS.md).

create table public.no_email_signups (
  id         bigint generated always as identity primary key,
  ip_hash    text not null check (ip_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now()
);

create index no_email_signups_created_at on public.no_email_signups (created_at);
create index no_email_signups_ip_hash on public.no_email_signups (ip_hash, created_at);

alter table public.no_email_signups enable row level security;
revoke all on public.no_email_signups from public, anon, authenticated;

comment on table public.no_email_signups is
  'Sign-ups without an email in the last day, by hashed network address, for the hourly limit (39.13).';

create or replace function public.claim_no_email_signup(p_ip_hash text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'A hashed network address is needed.';
  end if;

  -- One at a time, so two requests can't both take the last place.
  lock table public.no_email_signups in share row exclusive mode;

  delete from public.no_email_signups where created_at < now() - interval '1 day';

  if (select count(*) from public.no_email_signups
      where ip_hash = p_ip_hash and created_at > now() - interval '1 hour') >= 3
     or (select count(*) from public.no_email_signups
         where created_at > now() - interval '1 hour') >= 30 then
    return false;
  end if;

  insert into public.no_email_signups (ip_hash) values (p_ip_hash);
  return true;
end;
$$;

comment on function public.claim_no_email_signup(text) is
  'True (and counted) if another sign-up without an email is allowed this hour from this hashed address.';

revoke all on function public.claim_no_email_signup(text) from public, anon, authenticated;
grant execute on function public.claim_no_email_signup(text) to service_role;
