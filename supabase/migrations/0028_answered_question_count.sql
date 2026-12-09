-- 0028_answered_question_count.sql
-- How many different questions the signed-in person has answered (task 35.1), for the
-- thank-you note every 100 questions. Answering the same question again doesn't add
-- to it. Counting distinct values isn't possible through the data API in one cheap
-- request, hence a function.
--
--   * SECURITY INVOKER: it reads attempts under the caller's own row level security,
--     so it only ever counts the caller's answers. Logged out, it returns 0.
--   * Before this runs, the site shows no thank-you note rather than a wrong one.
--
-- Safe to run more than once. Run after 0027.

create or replace function public.my_answered_question_count()
returns integer
language sql
stable
security invoker
set search_path = ''
as $$
  select count(distinct a.question_id)::integer
    from public.attempts a
   where a.user_id = (select auth.uid());
$$;

revoke all on function public.my_answered_question_count() from public;
grant execute on function public.my_answered_question_count() to authenticated;
