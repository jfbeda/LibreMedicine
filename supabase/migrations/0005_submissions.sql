-- 0005_submissions.sql
-- Questions written by users through the website, waiting for review.
--
-- `content` holds the question exactly as it will appear in the question
-- file's front matter (checked against schema/question.schema.json by the app
-- before saving). Accepted submissions become question files through a pull
-- request (task 12.2); the file is the source of truth after that.
--
-- NOTE: not yet run against the owner's database (see BLOCKERS.md).

create type public.submission_status as enum ('pending', 'changes_requested', 'accepted', 'rejected');

create table public.submissions (
  id               uuid primary key default gen_random_uuid(),
  author_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  question_id      text not null unique check (question_id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(question_id) <= 80),
  content          jsonb not null,
  status           public.submission_status not null default 'pending',
  reviewer_comment text,
  reviewed_by      uuid references auth.users (id) on delete set null,
  pull_request_url text check (pull_request_url is null or pull_request_url ~ '^https://github\.com/'),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

comment on table public.submissions is
  'User-written questions awaiting review. content = the question file''s front matter as JSON.';

create index submissions_author_idx on public.submissions (author_id, created_at desc);
create index submissions_status_idx on public.submissions (status, created_at);

-- ---------------------------------------------------------------------------
-- Helper: is the person making this request a reviewer (or admin)?
-- SECURITY DEFINER so it can read profiles despite their RLS.
-- ---------------------------------------------------------------------------

create or replace function public.is_reviewer()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('reviewer', 'admin')
  );
$$;

-- ---------------------------------------------------------------------------
-- Guard: authors may edit their question while it is pending or sent back,
-- and any edit puts it back to "pending". Only reviewers may set the status,
-- write the reviewer comment, record the pull request, or edit a question once accepted or rejected.
-- Also keeps updated_at current. SECURITY INVOKER so current_user is the
-- real caller (the owner in the SQL editor is not 'authenticated').
-- ---------------------------------------------------------------------------

create or replace function public.guard_submission_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.id is distinct from old.id
     or new.author_id is distinct from old.author_id
     or new.question_id is distinct from old.question_id
     or new.created_at is distinct from old.created_at then
    raise exception 'These fields cannot be changed';
  end if;

  if current_user in ('authenticated', 'anon') and not public.is_reviewer() then
    if old.status not in ('pending', 'changes_requested') then
      raise exception 'This question has already been reviewed and can no longer be edited';
    end if;
    if new.reviewer_comment is distinct from old.reviewer_comment
       or new.reviewed_by is distinct from old.reviewed_by
       or new.pull_request_url is distinct from old.pull_request_url then
      raise exception 'Only reviewers can change the review';
    end if;
    -- An author's edit always goes back into the queue.
    new.status := 'pending';
  end if;

  new.updated_at := now();
  return new;
end;
$$;

create trigger submissions_guard_update
  before update on public.submissions
  for each row execute function public.guard_submission_update();

-- New submissions always start as pending with no review attached.
create or replace function public.guard_submission_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('authenticated', 'anon') then
    new.status := 'pending';
    new.reviewer_comment := null;
    new.reviewed_by := null;
    new.pull_request_url := null;
  end if;
  return new;
end;
$$;

create trigger submissions_guard_insert
  before insert on public.submissions
  for each row execute function public.guard_submission_insert();

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------

alter table public.submissions enable row level security;

-- Signed-in users can submit questions as themselves.
create policy "Users can submit their own questions"
  on public.submissions
  for insert
  to authenticated
  with check ((select auth.uid()) = author_id);

-- Authors can see their own submissions.
create policy "Authors can read their own submissions"
  on public.submissions
  for select
  to authenticated
  using ((select auth.uid()) = author_id);

-- Reviewers and admins can see every submission (the review queue).
create policy "Reviewers can read all submissions"
  on public.submissions
  for select
  to authenticated
  using (public.is_reviewer());

-- Authors can edit their own submissions (the guard trigger limits when and what).
create policy "Authors can edit their own submissions"
  on public.submissions
  for update
  to authenticated
  using ((select auth.uid()) = author_id)
  with check ((select auth.uid()) = author_id);

-- Reviewers and admins can update any submission (to review it).
create policy "Reviewers can review submissions"
  on public.submissions
  for update
  to authenticated
  using (public.is_reviewer())
  with check (public.is_reviewer());

-- No delete policy: submissions are kept for the record (they go if the author's account is deleted).

revoke all on public.submissions from anon;
