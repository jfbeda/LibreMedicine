-- 0017_tag_descriptions.sql
-- Tag descriptions (task 20.7), like Stack Exchange's tag wikis: a short
-- plain-English description per tag, written and improved by anyone signed in,
-- with every version kept. Descriptions are CC BY-SA 4.0, like questions.
--
--   tag_descriptions          the current description of each tag (anyone can read)
--   tag_description_versions  every saved version (admins read it directly; others
--                             through tag_description_history(), names only)
--   save_tag_description()    the only way to write; signed in; 30 saves an hour.
--                             An empty description clears it (the version is kept).
--
-- NOTE: not yet run against the owner's database (see BLOCKERS.md).

create table public.tag_descriptions (
  tag         text primary key check (tag ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(tag) <= 35),
  description text not null check (length(description) <= 300),
  version     integer not null default 1,
  updated_at  timestamptz not null default now()
);

create table public.tag_description_versions (
  id          bigint generated always as identity primary key,
  tag         text not null references public.tag_descriptions (tag) on delete cascade,
  version     integer not null,
  description text not null check (length(description) <= 300),
  editor_id   uuid references auth.users (id) on delete set null,
  created_at  timestamptz not null default now(),
  unique (tag, version)
);

create index tag_description_versions_editor_idx on public.tag_description_versions (editor_id, created_at desc);

comment on table public.tag_descriptions is 'Current description of each tag (task 20.7). CC BY-SA 4.0.';
comment on table public.tag_description_versions is 'Every saved version of every tag description.';

alter table public.tag_descriptions enable row level security;
alter table public.tag_description_versions enable row level security;

create policy "Anyone can read tag descriptions"
  on public.tag_descriptions for select to anon, authenticated using (true);

revoke all on public.tag_descriptions from anon, authenticated;
grant select on public.tag_descriptions to anon, authenticated;

create policy "Admins can read tag description versions"
  on public.tag_description_versions for select to authenticated using (public.is_admin());

revoke all on public.tag_description_versions from anon, authenticated;
grant select on public.tag_description_versions to authenticated;

create or replace function public.save_tag_description(p_tag text, p_description text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  text_ text := coalesce(trim(p_description), '');
  next_version integer;
begin
  if uid is null then
    raise exception 'You need to be signed in to edit a tag description';
  end if;
  if p_tag !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(p_tag) > 35 then
    raise exception 'Invalid tag';
  end if;
  if length(text_) > 300 then
    raise exception 'Keep the description under 300 characters';
  end if;
  if (select count(*) from public.tag_description_versions v
      where v.editor_id = uid and v.created_at > now() - interval '1 hour') >= 30 then
    raise exception 'Too many saves in the last hour. Please wait a little and try again.';
  end if;

  select d.version + 1 into next_version from public.tag_descriptions d where d.tag = p_tag for update;
  if next_version is null then
    insert into public.tag_descriptions (tag, description) values (p_tag, text_);
    next_version := 1;
  else
    update public.tag_descriptions set description = text_, version = next_version, updated_at = now()
    where tag = p_tag;
  end if;
  insert into public.tag_description_versions (tag, version, description, editor_id)
  values (p_tag, next_version, text_, uid);
  return next_version;
end;
$$;

revoke all on function public.save_tag_description(text, text) from public, anon;
grant execute on function public.save_tag_description(text, text) to authenticated;

-- Versions of one tag's description, newest first, with editors' usernames only.
create or replace function public.tag_description_history(p_tag text)
returns table (version integer, description text, created_at timestamptz, editor_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select v.version, v.description, v.created_at, coalesce(nullif(trim(p.display_name), ''), 'A user')
  from public.tag_description_versions v
  left join public.profiles p on p.id = v.editor_id
  where v.tag = p_tag
  order by v.version desc;
$$;

revoke all on function public.tag_description_history(text) from public, anon;
grant execute on function public.tag_description_history(text) to authenticated;
