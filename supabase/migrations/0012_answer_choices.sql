-- 0012_answer_choices.sql
-- How others answered (task 18.3): after answering, each option shows the share
-- of people who chose it.
--
-- attempts.chosen stores the option LETTER, but letters move: options are kept
-- in alphabetical order, so editing one option's text can re-letter the others.
-- Counting by letter would then credit old answers to the wrong option. So each
-- attempt now also stores the TEXT of the option chosen, and answers are counted
-- by text. An option that is reworded starts again from zero, which is right:
-- it is no longer the option people chose.
--
-- Attempts saved before this migration have no text and are not counted here
-- (they still count everywhere else).
--
-- NOTE: not yet run against the owner's database (see BLOCKERS.md).

alter table public.attempts
  add column chosen_text text
  check (chosen_text is null or (length(chosen_text) between 1 and 1000));

comment on column public.attempts.chosen_text is
  'The text of the option chosen, as shown at the time. Used to count answers per option across re-lettering.';

-- ---------------------------------------------------------------------------
-- Per-option totals for one question, without personal data.
-- Uses each person's FIRST attempt only (one vote per person, as in
-- question_stats()). SECURITY DEFINER so it can count everyone's rows; it
-- returns only totals per option text, never who answered.
-- ---------------------------------------------------------------------------

create or replace function public.answer_choice_counts(p_question_id text)
returns table (chosen_text text, people integer)
language sql
stable
security definer
set search_path = ''
as $$
  select first_attempts.chosen_text, count(*)::integer as people
  from (
    select distinct on (a.user_id) a.chosen_text
    from public.attempts a
    where a.question_id = p_question_id
    order by a.user_id, a.created_at, a.id
  ) as first_attempts
  where first_attempts.chosen_text is not null
  group by first_attempts.chosen_text;
$$;

comment on function public.answer_choice_counts(text) is
  'How many people chose each option text for one question (first attempts only). Totals only, no personal data.';

revoke all on function public.answer_choice_counts(text) from public, anon;
grant execute on function public.answer_choice_counts(text) to authenticated;
