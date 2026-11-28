-- 0018_tag_follows.sql
-- Following tags (task 20.8). A signed-in user can follow tags; Practise shows them
-- first as "Your tags". Follows are private, like attempts: each person sees and
-- changes only their own. At most 50 per person.
--
-- NOTE: not yet run against the owner's database (see BLOCKERS.md).

create table public.tag_follows (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  tag        text not null check (tag ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(tag) <= 35 and tag <> 'needs-reference'),
  created_at timestamptz not null default now(),
  primary key (user_id, tag)
);

comment on table public.tag_follows is 'Tags each user follows (task 20.8). Private to the user.';

alter table public.tag_follows enable row level security;

create policy "Users read their own follows"
  on public.tag_follows for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Users follow tags for themselves, up to 50"
  on public.tag_follows for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (select count(*) from public.tag_follows f where f.user_id = (select auth.uid())) < 50
  );

create policy "Users unfollow their own tags"
  on public.tag_follows for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.tag_follows from anon, authenticated;
grant select, insert, delete on public.tag_follows to authenticated;
