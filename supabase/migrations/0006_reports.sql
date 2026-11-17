-- 0006_reports.sql
-- "Report an error" on a question. Reports go to the review queue, where a
-- reviewer resolves or dismisses them.
--
-- NOTE: not yet run against the owner's database (see BLOCKERS.md).

create type public.report_reason as enum (
  'answer_wrong',
  'explanation_wrong',
  'unclear',
  'reference_problem',
  'other'
);

create type public.report_status as enum ('open', 'resolved', 'dismissed');

create table public.reports (
  id              uuid primary key default gen_random_uuid(),
  reporter_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  question_id     text not null check (question_id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(question_id) <= 80),
  reason          public.report_reason not null,
  details         text not null check (length(trim(details)) between 10 and 4000),
  source          text check (source is null or length(source) <= 1000),
  status          public.report_status not null default 'open',
  resolution_note text check (resolution_note is null or length(resolution_note) <= 4000),
  resolved_by     uuid references auth.users (id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

comment on table public.reports is
  'Error reports on questions. Open reports appear in the review queue.';

create index reports_open_idx on public.reports (status, created_at);
create index reports_question_idx on public.reports (question_id);
create index reports_reporter_idx on public.reports (reporter_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Guards: a new report is always open with no resolution attached; only
-- reviewers can change a report, and only its status and resolution.
-- SECURITY INVOKER, so current_user is the real caller.
-- ---------------------------------------------------------------------------

create or replace function public.guard_report_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('authenticated', 'anon') then
    new.status := 'open';
    new.resolution_note := null;
    new.resolved_by := null;
  end if;
  return new;
end;
$$;

create trigger reports_guard_insert
  before insert on public.reports
  for each row execute function public.guard_report_insert();

create or replace function public.guard_report_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.id is distinct from old.id
     or new.reporter_id is distinct from old.reporter_id
     or new.question_id is distinct from old.question_id
     or new.reason is distinct from old.reason
     or new.details is distinct from old.details
     or new.source is distinct from old.source
     or new.created_at is distinct from old.created_at then
    raise exception 'Only the status and resolution of a report can be changed';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger reports_guard_update
  before update on public.reports
  for each row execute function public.guard_report_update();

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------

alter table public.reports enable row level security;

-- Signed-in users can report an error, as themselves.
create policy "Users can report errors"
  on public.reports
  for insert
  to authenticated
  with check ((select auth.uid()) = reporter_id);

-- Reporters can see their own reports (and what happened to them).
create policy "Reporters can read their own reports"
  on public.reports
  for select
  to authenticated
  using ((select auth.uid()) = reporter_id);

-- Reviewers and admins can see every report.
create policy "Reviewers can read all reports"
  on public.reports
  for select
  to authenticated
  using (public.is_reviewer());

-- Only reviewers and admins can resolve or dismiss reports.
create policy "Reviewers can resolve reports"
  on public.reports
  for update
  to authenticated
  using (public.is_reviewer())
  with check (public.is_reviewer());

-- No delete policy: reports are kept for the record.

revoke all on public.reports from anon;
