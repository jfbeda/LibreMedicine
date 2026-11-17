-- 0007_trust.sql
-- Trust levels (PLAN.md, "Trust levels"; decision D5).
--   * A user becomes a "contributor" automatically when their first question
--     is accepted. This is a credit, not a permission gate.
--   * "reviewer" is never automatic. Admins see who meets the bar (computed in
--     the app from user_trust_stats()) and decide.
--
-- NOTE: not yet run against the owner's database (see BLOCKERS.md).

-- ---------------------------------------------------------------------------
-- Automatic "contributor" credit on a first accepted question.
-- SECURITY DEFINER so it can change the role despite the role guard (the
-- guard only blocks app users; this runs as the function owner).
-- ---------------------------------------------------------------------------

create or replace function public.credit_contributor()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'accepted' and old.status is distinct from 'accepted' then
    update public.profiles set role = 'contributor'
    where id = new.author_id and role = 'user';
  end if;
  return new;
end;
$$;

create trigger submissions_credit_contributor
  after update of status on public.submissions
  for each row execute function public.credit_contributor();

-- ---------------------------------------------------------------------------
-- Per-user totals for the admin "People" page. Admins only: anyone else gets
-- an error. Returns email so admins can tell people apart.
-- ---------------------------------------------------------------------------

create or replace function public.user_trust_stats()
returns table (
  user_id uuid,
  email text,
  display_name text,
  role public.user_role,
  joined timestamptz,
  accepted_questions integer,
  upheld_reports integer,
  dismissed_reports integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can see people''s trust totals';
  end if;

  return query
  select
    p.id,
    u.email::text,
    p.display_name,
    p.role,
    p.created_at,
    (select count(*)::integer from public.submissions s where s.author_id = p.id and s.status = 'accepted'),
    (select count(*)::integer from public.reports r where r.reporter_id = p.id and r.status = 'resolved'),
    (select count(*)::integer from public.reports r where r.reporter_id = p.id and r.status = 'dismissed')
  from public.profiles p
  join auth.users u on u.id = p.id
  order by p.created_at;
end;
$$;

comment on function public.user_trust_stats() is
  'Admins only: each user''s role and the totals used to suggest reviewers.';

revoke all on function public.user_trust_stats() from public, anon;
grant execute on function public.user_trust_stats() to authenticated;
