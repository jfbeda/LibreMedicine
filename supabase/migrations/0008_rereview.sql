-- 0008_rereview.sql
-- How many DIFFERENT people have an open error report on each question.
-- The app takes a question out of rotation at a threshold (see
-- web/lib/review/rereview.ts). Totals only: no reporter is identified.
-- SECURITY DEFINER so it can count everyone's reports.
--
-- NOTE: not yet run against the owner's database (see BLOCKERS.md).

create or replace function public.question_open_reports()
returns table (question_id text, reporters integer)
language sql
stable
security definer
set search_path = ''
as $$
  select r.question_id, count(distinct r.reporter_id)::integer
  from public.reports r
  where r.status = 'open'
  group by r.question_id;
$$;

comment on function public.question_open_reports() is
  'Per-question count of different people with an open error report. No personal data.';

revoke all on function public.question_open_reports() from public, anon;
grant execute on function public.question_open_reports() to authenticated;
