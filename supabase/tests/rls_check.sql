-- rls_check.sql
-- Checks the database security rules, acting as signed-in and logged-out users:
--   0001_profiles.sql: sign-up trigger, row level security, role guard
--   0002_attempts.sql: attempts are private, immutable and counted once per person
--   0003_ratings.sql: ratings are private, one per person per question, totals only
--   0004_difficulty.sql: difficulty votes are private; shared data is pseudonymous or totals
--   0005_submissions.sql: authors see and edit their own; only reviewers review
--   0006_reports.sql: reporters see their own; only reviewers resolve
--   0007_trust.sql: first accepted question credits a contributor; trust totals are admin-only
--   0008_rereview.sql: open-report counts are per distinct person
--   0009_open_bank.sql: anyone signed in can save and edit; versions, privacy, rate limit, admin revert and hide
--   0010_community_quality.sql: rating totals public; keep-visible overrides are admin-only
--   0011_question_images.sql: image bucket limits; uploads only into your own folder
--   0012_answer_choices.sql: per-option totals count first attempts only; not for logged-out visitors
--   0013_minor_edits.sql: minor edits keep options and answer, record renames; totals by version
--   0014_image_cleanup.sql: unused image files can be deleted; uploads in progress can't
--   0015_restore_for_all.sql: anyone signed in can restore a version, rate-limited and credited
--   0016_tag_synonyms.sql: only admins merge tags; questions get new versions; synonyms are public
--   0017_tag_descriptions.sql: anyone signed in edits descriptions, with history and an hourly limit
--   0018_tag_follows.sql: removed again by 0026_drop_tag_follows.sql
--   0019_edit_conflicts.sql and 0020_restore_renames.sql: saves from out-of-date pages; restore renames
--   0021_delete_questions.sql: only admins delete and undo; deleted ids are public, reasons aren't
--   0022_username_at_signup.sql: the username from the sign-up form lands on the profile
--   0023_feedback.sql: anyone can send feedback, rate-limited; only admins read it or mark it done
--   0024_delete_my_account.sql: people delete only their own account; questions stay, credited "Anonymous"
--   0025_suspend_users.sql: only admins suspend; suspended accounts can't write anything public
--   0026_drop_tag_follows.sql: the tag_follows table is gone
--   0027_unique_usernames.sql: usernames are unique, ignoring capitals; sign-up skips a taken one
--   0028_answered_question_count.sql: counts the caller's own different questions answered
--   0029_question_comments.sql: comments only through their functions; writers and moderators delete
--   0030_write_prompt_setting.sql: people change only their own setting
--   0031_edit_flags.sql: anyone flags an edit once; only admins see and clear flags
--   0032_anonymise_on_delete.sql: credits become "Anonymous" however an account is deleted
--   0033_my_data.sql: "Download my data" returns only the caller's own data
--   0034_no_email_signups.sql: removed again by 0035_drop_no_email_signup_limit.sql
--   0036_question_drafts.sql: drafts are private to their writer, capped at 50, in "Download my data"
--   0037_default_exam.sql: people set only their own default exam, and only to a valid code
-- Run it after every migration has been run.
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

-- The username sent at sign-up becomes the display name (0022), tidied; a bad
-- one is ignored (falling back to the Google name) without blocking the sign-up.
insert into auth.users (id, email, raw_user_meta_data) values
  ('66666666-6666-6666-6666-666666666666', 'rls-test-f@example.invalid', '{"username":"  Dr   Test F "}'),
  ('77777777-7777-7777-7777-777777777777', 'rls-test-g@example.invalid', '{"username":"x","full_name":"Google G"}'),
  ('88888888-8888-8888-8888-888888888888', 'rls-test-h@example.invalid', '{"username":"Anonymous"}');

do $$
begin
  if (select display_name from public.profiles where id = '66666666-6666-6666-6666-666666666666')
     is distinct from 'Dr Test F' then
    raise exception 'FAIL: sign-up trigger did not copy the tidied username into display_name';
  end if;
  if (select display_name from public.profiles where id = '77777777-7777-7777-7777-777777777777')
     is distinct from 'Google G' then
    raise exception 'FAIL: sign-up trigger did not fall back to the Google name for a too-short username';
  end if;
  if not exists (select 1 from public.profiles
                 where id = '88888888-8888-8888-8888-888888888888' and display_name is null) then
    raise exception 'FAIL: sign-up trigger accepted the reserved username "Anonymous"';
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

-- ===========================================================================
-- Attempts (0002_attempts.sql)
-- Uses a made-up question id so it can't mix with real answers.
-- ===========================================================================

-- Act as user A.
set local role authenticated;

-- A answers the same question twice: wrong first, then right.
insert into public.attempts (question_id, chosen, correct) values ('rls-check-question-001', 'A', false);
insert into public.attempts (question_id, chosen, correct) values ('rls-check-question-001', 'B', true);

do $$
begin
  if (select count(*) from public.attempts where question_id = 'rls-check-question-001') <> 2 then
    raise exception 'FAIL: a user cannot see their own two attempts';
  end if;
end $$;

-- A cannot record an attempt in B's name.
do $$
begin
  begin
    insert into public.attempts (user_id, question_id, chosen, correct)
    values ('22222222-2222-2222-2222-222222222222', 'rls-check-question-001', 'A', true);
    raise exception 'FAIL: a user recorded an attempt for someone else';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
end $$;

-- A cannot change or delete an attempt.
do $$
begin
  update public.attempts set correct = true where question_id = 'rls-check-question-001';
  if found then
    raise exception 'FAIL: a user changed an attempt';
  end if;
  delete from public.attempts where question_id = 'rls-check-question-001';
  if found then
    raise exception 'FAIL: a user deleted an attempt';
  end if;
end $$;

-- Now act as user B.
do $$
begin
  perform set_config('request.jwt.claims',
    '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
end $$;

-- B cannot see A's attempts.
do $$
begin
  if (select count(*) from public.attempts where question_id = 'rls-check-question-001') <> 0 then
    raise exception 'FAIL: a user can see someone else''s attempts';
  end if;
end $$;

insert into public.attempts (question_id, chosen, correct) values ('rls-check-question-001', 'B', true);

-- Shared stats use each person's FIRST attempt: A (wrong first) + B (right) = 2 people, 1 correct.
do $$
declare
  s record;
begin
  select * into s from public.question_stats() where question_id = 'rls-check-question-001';
  if s.people is distinct from 2 or s.correct is distinct from 1 then
    raise exception 'FAIL: question_stats() gave % people / % correct, expected 2 / 1', s.people, s.correct;
  end if;
end $$;

-- Per-option totals (0012) count each person's FIRST attempt by option text.
-- B answers "Apixaban", then "Warfarin"; only the first counts.
insert into public.attempts (question_id, chosen, correct, chosen_text)
values ('rls-check-question-002', 'A', true, 'Apixaban');
insert into public.attempts (question_id, chosen, correct, chosen_text)
values ('rls-check-question-002', 'D', false, 'Warfarin');

do $$
declare
  n integer;
  total integer;
begin
  select people into n from public.answer_choice_counts('rls-check-question-002') where chosen_text = 'Apixaban';
  select coalesce(sum(people), 0) into total from public.answer_choice_counts('rls-check-question-002');
  if n is distinct from 1 or total is distinct from 1 then
    raise exception 'FAIL: answer_choice_counts() gave % for Apixaban and % in total, expected 1 and 1', n, total;
  end if;
end $$;

-- Logged-out visitors can't read attempts or call the stats function.
reset role;
set local role anon;

do $$
begin
  begin
    perform 1 from public.attempts limit 1;
    raise exception 'FAIL: a logged-out visitor can read attempts';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;

  begin
    perform 1 from public.question_stats() limit 1;
    raise exception 'FAIL: a logged-out visitor can call question_stats()';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;

  begin
    perform 1 from public.answer_choice_counts('rls-check-question-002') limit 1;
    raise exception 'FAIL: a logged-out visitor can call answer_choice_counts()';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
end $$;

reset role;

-- ===========================================================================
-- Ratings (0003_ratings.sql)
-- ===========================================================================

-- Act as user A again.
do $$
begin
  perform set_config('request.jwt.claims',
    '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
end $$;
set local role authenticated;

insert into public.ratings (question_id, stars) values ('rls-check-question-001', 5);

-- A second rating of the same question is refused (one per person); changing it works.
do $$
begin
  begin
    insert into public.ratings (question_id, stars) values ('rls-check-question-001', 1);
    raise exception 'FAIL: a user rated the same question twice';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;

  update public.ratings set stars = 4 where question_id = 'rls-check-question-001';
  if not found then
    raise exception 'FAIL: a user could not change their own rating';
  end if;
end $$;

-- A cannot rate in B's name, or give an out-of-range rating.
do $$
begin
  begin
    insert into public.ratings (user_id, question_id, stars)
    values ('22222222-2222-2222-2222-222222222222', 'rls-check-question-001', 5);
    raise exception 'FAIL: a user rated for someone else';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;

  begin
    insert into public.ratings (question_id, stars) values ('rls-check-question-002', 6);
    raise exception 'FAIL: a 6-star rating was accepted';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
end $$;

-- B rates too, and cannot see or change A's rating.
do $$
begin
  perform set_config('request.jwt.claims',
    '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
end $$;

do $$
begin
  if (select count(*) from public.ratings where question_id = 'rls-check-question-001') <> 0 then
    raise exception 'FAIL: a user can see someone else''s rating';
  end if;
  update public.ratings set stars = 1 where question_id = 'rls-check-question-001';
  if found then
    raise exception 'FAIL: a user changed someone else''s rating';
  end if;
end $$;

insert into public.ratings (question_id, stars, unclear) values ('rls-check-question-001', 2, true);

-- Totals: 2 ratings (4 and 2 stars), mean 3, one "unclear".
do $$
declare
  s record;
begin
  select * into s from public.question_rating_stats() where question_id = 'rls-check-question-001';
  if s.ratings is distinct from 2 or s.mean_stars is distinct from 3.000 or s.unclear is distinct from 1 then
    raise exception 'FAIL: question_rating_stats() gave % ratings, mean %, % unclear; expected 2, 3, 1',
      s.ratings, s.mean_stars, s.unclear;
  end if;
end $$;

-- Logged-out visitors get nothing.
reset role;
set local role anon;

do $$
begin
  begin
    perform 1 from public.ratings limit 1;
    raise exception 'FAIL: a logged-out visitor can read ratings';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;

  -- (question_rating_stats() is opened to logged-out visitors in 0010; totals only.)
end $$;

reset role;

-- ===========================================================================
-- Difficulty (0004_difficulty.sql)
-- ===========================================================================

-- Act as user A.
do $$
begin
  perform set_config('request.jwt.claims',
    '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
end $$;
set local role authenticated;

insert into public.difficulty_votes (question_id, level) values ('rls-check-question-001', 4);

do $$
begin
  -- One vote per person per question, and no changing it.
  begin
    insert into public.difficulty_votes (question_id, level) values ('rls-check-question-001', 2);
    raise exception 'FAIL: a user voted twice on the same question';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;

  update public.difficulty_votes set level = 1 where question_id = 'rls-check-question-001';
  if found then
    raise exception 'FAIL: a user changed a difficulty vote';
  end if;

  -- No voting in someone else's name.
  begin
    insert into public.difficulty_votes (user_id, question_id, level)
    values ('22222222-2222-2222-2222-222222222222', 'rls-check-question-001', 5);
    raise exception 'FAIL: a user voted for someone else';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
end $$;

-- B can't see A's vote; B votes 2. Totals: 2 votes, mean 3.
do $$
begin
  perform set_config('request.jwt.claims',
    '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
end $$;

do $$
begin
  if (select count(*) from public.difficulty_votes where question_id = 'rls-check-question-001') <> 0 then
    raise exception 'FAIL: a user can see someone else''s difficulty vote';
  end if;
end $$;

insert into public.difficulty_votes (question_id, level) values ('rls-check-question-001', 2);

do $$
declare
  s record;
begin
  select * into s from public.question_difficulty_votes() where question_id = 'rls-check-question-001';
  if s.votes is distinct from 2 or s.mean_level is distinct from 3.000 then
    raise exception 'FAIL: question_difficulty_votes() gave % votes, mean %; expected 2, 3', s.votes, s.mean_level;
  end if;
end $$;

-- First attempts for the Elo replay: A's first (wrong) and B's (right), with pseudonymous keys.
do $$
declare
  n integer;
  keys integer;
  right_count integer;
begin
  select count(*), count(distinct user_key), count(*) filter (where correct)
    into n, keys, right_count
  from public.first_attempts_for_difficulty()
  where question_id = 'rls-check-question-001';
  if n <> 2 or keys <> 2 or right_count <> 1 then
    raise exception 'FAIL: first_attempts_for_difficulty() gave % rows, % users, % right; expected 2, 2, 1',
      n, keys, right_count;
  end if;
end $$;

-- Logged-out visitors get nothing.
reset role;
set local role anon;

do $$
begin
  begin
    perform 1 from public.difficulty_votes limit 1;
    raise exception 'FAIL: a logged-out visitor can read difficulty votes';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;

  begin
    perform 1 from public.first_attempts_for_difficulty() limit 1;
    raise exception 'FAIL: a logged-out visitor can call first_attempts_for_difficulty()';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
end $$;

reset role;

-- ===========================================================================
-- Submissions (0005_submissions.sql)
-- At this point user A is an admin (promoted above) and B is a reviewer.
-- Make B a plain user for these checks, then add a third user C as reviewer.
-- ===========================================================================

update public.profiles set role = 'user' where id = '22222222-2222-2222-2222-222222222222';
insert into auth.users (id, email) values ('33333333-3333-3333-3333-333333333333', 'rls-test-c@example.invalid');
update public.profiles set role = 'reviewer' where id = '33333333-3333-3333-3333-333333333333';

-- Act as B (plain user).
do $$
begin
  perform set_config('request.jwt.claims',
    '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
end $$;
set local role authenticated;

-- B submits; trying to self-accept is overridden to pending.
insert into public.submissions (question_id, content, status, reviewer_comment)
values ('rls-check-submission-001', '{"stem": "test"}', 'accepted', 'I approve myself');

do $$
declare
  s record;
begin
  select * into s from public.submissions where question_id = 'rls-check-submission-001';
  if s.status <> 'pending' or s.reviewer_comment is not null then
    raise exception 'FAIL: a new submission was not forced to pending without a review';
  end if;

  -- B can edit the content while pending.
  update public.submissions set content = '{"stem": "edited"}' where question_id = 'rls-check-submission-001';
  if not found then
    raise exception 'FAIL: an author could not edit their pending submission';
  end if;

  -- B cannot approve it or write the review.
  begin
    update public.submissions set reviewer_comment = 'Looks great' where question_id = 'rls-check-submission-001';
    raise exception 'FAIL: an author wrote their own review';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;

  update public.submissions set status = 'accepted' where question_id = 'rls-check-submission-001';
  if (select status from public.submissions where question_id = 'rls-check-submission-001') <> 'pending' then
    raise exception 'FAIL: an author accepted their own submission';
  end if;

  begin
    update public.submissions set pull_request_url = 'https://github.com/x/y/pull/1'
    where question_id = 'rls-check-submission-001';
    raise exception 'FAIL: an author set the pull request link';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;

  -- B cannot submit in someone else's name.
  begin
    insert into public.submissions (author_id, question_id, content)
    values ('11111111-1111-1111-1111-111111111111', 'rls-check-submission-002', '{}');
    raise exception 'FAIL: a user submitted in someone else''s name';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;

  -- B cannot delete it.
  delete from public.submissions where question_id = 'rls-check-submission-001';
  if found then
    raise exception 'FAIL: an author deleted a submission';
  end if;
end $$;

-- Act as C (reviewer): can see it and request changes.
do $$
begin
  perform set_config('request.jwt.claims',
    '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
end $$;

do $$
begin
  if (select count(*) from public.submissions where question_id = 'rls-check-submission-001') <> 1 then
    raise exception 'FAIL: a reviewer cannot see a submission';
  end if;
  update public.submissions
  set status = 'changes_requested', reviewer_comment = 'Please add a reference',
      reviewed_by = '33333333-3333-3333-3333-333333333333'
  where question_id = 'rls-check-submission-001';
  if not found then
    raise exception 'FAIL: a reviewer could not review a submission';
  end if;
end $$;

-- Act as A (admin, not the author): can see it. Then as a stranger D: can't.
do $$
begin
  perform set_config('request.jwt.claims',
    '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
  if (select count(*) from public.submissions where question_id = 'rls-check-submission-001') <> 1 then
    raise exception 'FAIL: an admin cannot see a submission';
  end if;
end $$;

reset role;
insert into auth.users (id, email) values ('44444444-4444-4444-4444-444444444444', 'rls-test-d@example.invalid');
set local role authenticated;

do $$
begin
  perform set_config('request.jwt.claims',
    '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
  if (select count(*) from public.submissions where question_id = 'rls-check-submission-001') <> 0 then
    raise exception 'FAIL: a user can see someone else''s submission';
  end if;
end $$;

-- Back to B: after changes were requested, editing sends it back to pending.
do $$
begin
  perform set_config('request.jwt.claims',
    '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
  update public.submissions set content = '{"stem": "edited again"}' where question_id = 'rls-check-submission-001';
  if (select status from public.submissions where question_id = 'rls-check-submission-001') <> 'pending' then
    raise exception 'FAIL: an author''s edit did not return the submission to pending';
  end if;
end $$;

-- Once accepted (by C), B can no longer edit it.
do $$
begin
  perform set_config('request.jwt.claims',
    '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
  update public.submissions set status = 'accepted' where question_id = 'rls-check-submission-001';

  perform set_config('request.jwt.claims',
    '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
  begin
    update public.submissions set content = '{"stem": "late edit"}' where question_id = 'rls-check-submission-001';
    raise exception 'FAIL: an author edited an accepted submission';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
end $$;

-- Logged-out visitors get nothing.
reset role;
set local role anon;

do $$
begin
  begin
    perform 1 from public.submissions limit 1;
    raise exception 'FAIL: a logged-out visitor can read submissions';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
end $$;

reset role;

-- ===========================================================================
-- Reports (0006_reports.sql). B is a plain user, C a reviewer, D a stranger.
-- ===========================================================================

set local role authenticated;

do $$
begin
  perform set_config('request.jwt.claims',
    '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
end $$;

-- B reports an error; trying to pre-resolve it is overridden.
insert into public.reports (question_id, reason, details, status, resolution_note)
values ('rls-check-question-001', 'answer_wrong', 'The guideline changed last year.', 'resolved', 'self-resolved');

do $$
declare
  r record;
begin
  select * into r from public.reports where question_id = 'rls-check-question-001';
  if r.status <> 'open' or r.resolution_note is not null then
    raise exception 'FAIL: a new report was not forced to open';
  end if;

  -- Too-short details are refused.
  begin
    insert into public.reports (question_id, reason, details) values ('rls-check-question-001', 'other', 'bad');
    raise exception 'FAIL: a report with almost no details was accepted';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;

  -- B cannot resolve it.
  update public.reports set status = 'dismissed' where question_id = 'rls-check-question-001';
  if found then
    raise exception 'FAIL: a reporter resolved their own report';
  end if;
end $$;

-- D cannot see B's report.
do $$
begin
  perform set_config('request.jwt.claims',
    '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
  if (select count(*) from public.reports where question_id = 'rls-check-question-001') <> 0 then
    raise exception 'FAIL: a user can see someone else''s report';
  end if;
end $$;

-- C (reviewer) sees it and resolves it, but cannot rewrite what was reported.
do $$
begin
  perform set_config('request.jwt.claims',
    '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
  if (select count(*) from public.reports where question_id = 'rls-check-question-001') <> 1 then
    raise exception 'FAIL: a reviewer cannot see a report';
  end if;

  update public.reports
  set status = 'resolved', resolution_note = 'Fixed in the question file',
      resolved_by = '33333333-3333-3333-3333-333333333333'
  where question_id = 'rls-check-question-001';
  if not found then
    raise exception 'FAIL: a reviewer could not resolve a report';
  end if;

  begin
    update public.reports set details = 'rewritten by reviewer' where question_id = 'rls-check-question-001';
    raise exception 'FAIL: a reviewer rewrote a report';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
end $$;

-- Logged-out visitors get nothing.
reset role;
set local role anon;

do $$
begin
  begin
    perform 1 from public.reports limit 1;
    raise exception 'FAIL: a logged-out visitor can read reports';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
end $$;

reset role;

-- ===========================================================================
-- Trust (0007_trust.sql). B is a plain user whose submission C accepted above.
-- ===========================================================================

do $$
begin
  if (select role from public.profiles where id = '22222222-2222-2222-2222-222222222222') <> 'contributor' then
    raise exception 'FAIL: an accepted question did not make its author a contributor';
  end if;
end $$;

set local role authenticated;

-- A (admin) can read trust totals; B's shows one accepted question and one upheld report.
do $$
declare
  t record;
begin
  perform set_config('request.jwt.claims',
    '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
  select * into t from public.user_trust_stats() where user_id = '22222222-2222-2222-2222-222222222222';
  if t.accepted_questions is distinct from 1 or t.upheld_reports is distinct from 1 then
    raise exception 'FAIL: user_trust_stats() gave % accepted, % upheld; expected 1, 1',
      t.accepted_questions, t.upheld_reports;
  end if;
end $$;

-- C (reviewer, not admin) cannot.
do $$
begin
  perform set_config('request.jwt.claims',
    '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
  begin
    perform 1 from public.user_trust_stats() limit 1;
    raise exception 'FAIL: a non-admin read trust totals';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
end $$;

reset role;

-- ===========================================================================
-- Re-review (0008_rereview.sql): two reports from B on one question, one from D,
-- counts as 2 different people.
-- ===========================================================================

set local role authenticated;

do $$
begin
  perform set_config('request.jwt.claims',
    '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
end $$;
insert into public.reports (question_id, reason, details) values ('rls-check-question-003', 'other', 'First report from B.');
insert into public.reports (question_id, reason, details) values ('rls-check-question-003', 'other', 'Second report from B.');

do $$
begin
  perform set_config('request.jwt.claims',
    '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
end $$;
insert into public.reports (question_id, reason, details) values ('rls-check-question-003', 'unclear', 'A report from D.');

do $$
begin
  if (select reporters from public.question_open_reports() where question_id = 'rls-check-question-003') <> 2 then
    raise exception 'FAIL: question_open_reports() did not count distinct people';
  end if;
end $$;

reset role;
set local role anon;

-- (question_open_reports() is opened to logged-out visitors in 0010; counts only.)

reset role;

-- ===========================================================================
-- Open bank (0009_open_bank.sql). B writes and edits; A is an admin; D is another user.
-- ===========================================================================

set local role authenticated;

do $$
declare
  v integer;
begin
  perform set_config('request.jwt.claims',
    '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
  v := public.save_question('rls-check-bank-001', '{"id": "rls-check-bank-001", "stem": "first"}', 'Written');
  if v <> 1 then raise exception 'FAIL: a new question did not start at version 1'; end if;

  -- Anyone signed in can edit it (here D), and each save is a new version.
  perform set_config('request.jwt.claims',
    '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
  v := public.save_question('rls-check-bank-001', '{"id": "rls-check-bank-001", "stem": "second"}', 'Fixed typo');
  if v <> 2 then raise exception 'FAIL: an edit did not create version 2'; end if;

  -- Content whose id doesn't match is refused.
  begin
    perform public.save_question('rls-check-bank-001', '{"id": "something-else"}');
    raise exception 'FAIL: mismatched content id was accepted';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;

  -- No direct writes to the tables.
  begin
    update public.bank_questions set content = '{"id": "rls-check-bank-001"}' where id = 'rls-check-bank-001';
    if found then raise exception 'FAIL: a user wrote to bank_questions directly'; end if;
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;

  -- Raw versions (with editor ids) are admins-only; history shows names only.
  if (select count(*) from public.question_versions where question_id = 'rls-check-bank-001') <> 0 then
    raise exception 'FAIL: a non-admin can read raw question versions';
  end if;
  if (select count(*) from public.question_history('rls-check-bank-001')) <> 2 then
    raise exception 'FAIL: question_history() did not return both versions';
  end if;

  -- created_by is not readable.
  begin
    perform created_by from public.bank_questions limit 1;
    raise exception 'FAIL: created_by is readable';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;

  -- Only the creator sees it in my_questions().
  if exists (select 1 from public.my_questions() where id = 'rls-check-bank-001') then
    raise exception 'FAIL: my_questions() shows someone else''s question';
  end if;

  -- Non-admins cannot hide. (Since 0015 anyone signed in can restore; checked further down.)
  begin
    perform public.set_question_hidden('rls-check-bank-001', true);
    raise exception 'FAIL: a non-admin hid a question';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;

  -- B sees it in my_questions().
  perform set_config('request.jwt.claims',
    '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
  if not exists (select 1 from public.my_questions() where id = 'rls-check-bank-001') then
    raise exception 'FAIL: my_questions() does not show the creator''s question';
  end if;

  -- A (admin) reverts to version 1 (saved as version 3) and hides it.
  perform set_config('request.jwt.claims',
    '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
  v := public.revert_question('rls-check-bank-001', 1);
  if v <> 3 or (select content->>'stem' from public.bank_questions where id = 'rls-check-bank-001') <> 'first' then
    raise exception 'FAIL: revert did not restore version 1 as version 3';
  end if;
  perform public.set_question_hidden('rls-check-bank-001', true);

  -- D sees the row marked hidden (so the app leaves it out rather than falling back to a file).
  perform set_config('request.jwt.claims',
    '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
  if (select hidden from public.bank_questions where id = 'rls-check-bank-001') is distinct from true then
    raise exception 'FAIL: the hidden flag is not visible, so a hidden edit could fall back to its file';
  end if;
end $$;

-- Rate limit: D has saved once; 29 more are allowed, the next is refused.
do $$
begin
  perform set_config('request.jwt.claims',
    '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
  for i in 1..29 loop
    perform public.save_question('rls-check-bank-002', '{"id": "rls-check-bank-002"}');
  end loop;
  begin
    perform public.save_question('rls-check-bank-002', '{"id": "rls-check-bank-002"}');
    raise exception 'FAIL: the hourly save limit was not applied';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
  -- Restoring counts towards the same limit (0015).
  begin
    perform public.revert_question('rls-check-bank-002', 1, 'Restore after the limit');
    raise exception 'FAIL: a restore was allowed past the hourly save limit';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
end $$;

-- Logged-out visitors can read visible questions but not save.
reset role;
set local role anon;

do $$
begin
  if not exists (select 1 from public.bank_questions where id = 'rls-check-bank-002') then
    raise exception 'FAIL: a logged-out visitor cannot read a visible question';
  end if;
  begin
    perform public.save_question('rls-check-bank-003', '{"id": "rls-check-bank-003"}');
    raise exception 'FAIL: a logged-out visitor saved a question';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
end $$;

reset role;

-- ===========================================================================
-- Minor edits (0013_minor_edits.sql). B writes a question, then makes minor edits.
-- ===========================================================================

set local role authenticated;

do $$
declare
  v integer;
  base jsonb := '{"id": "rls-check-minor-001", "answer": "B",
                  "options": {"A": "Apixaban", "B": "Aspirin", "C": "Heparin", "D": "Warfrin"}}';
begin
  perform set_config('request.jwt.claims',
    '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
  v := public.save_question('rls-check-minor-001', base, 'Written');

  -- A minor edit fixing an option's spelling saves without a summary, with the rename recorded.
  v := public.save_question('rls-check-minor-001',
    jsonb_set(base, '{options,D}', '"Warfarin"'), null, 'site', true, '[{"from": "Warfrin", "to": "Warfarin"}]');
  if v <> 2 then raise exception 'FAIL: a minor edit did not create version 2'; end if;
  if (select minor from public.question_history('rls-check-minor-001') where version = 2) is distinct from true
     or (select minor from public.question_history('rls-check-minor-001') where version = 1) is distinct from false then
    raise exception 'FAIL: question_history() does not mark minor edits';
  end if;
  if (select count(*) from public.question_option_renames('rls-check-minor-001')
      where version = 2 and renames = '[{"from": "Warfrin", "to": "Warfarin"}]') <> 1 then
    raise exception 'FAIL: question_option_renames() did not return the minor edit''s rename';
  end if;

  -- A minor edit can't change the correct answer...
  begin
    perform public.save_question('rls-check-minor-001',
      jsonb_set(jsonb_set(base, '{options,D}', '"Warfarin"'), '{answer}', '"A"'), null, 'site', true);
    raise exception 'FAIL: a minor edit changed the correct answer';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
  -- ...or add an option...
  begin
    perform public.save_question('rls-check-minor-001',
      jsonb_set(jsonb_set(base, '{options,D}', '"Warfarin"'), '{options,E}', '"Clopidogrel"'), null, 'site', true);
    raise exception 'FAIL: a minor edit added an option';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
  -- ...or record a rename from text that wasn't an option.
  begin
    perform public.save_question('rls-check-minor-001',
      jsonb_set(base, '{options,D}', '"Warfarin"'), null, 'site', true, '[{"from": "Clopidogrel", "to": "Warfarin"}]');
    raise exception 'FAIL: a minor edit recorded a rename from a text that was not an option';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
  -- A normal edit can't record renames.
  begin
    perform public.save_question('rls-check-minor-001',
      jsonb_set(base, '{options,D}', '"Warfarin"'), 'Edit', 'site', false, '[{"from": "Warfarin", "to": "Warfarin"}]');
    raise exception 'FAIL: a normal edit recorded option renames';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
end $$;

-- Per-option totals by version. (Everything in this transaction shares one
-- timestamp, so version 1 and the first answers are moved back in time.)
reset role;
update public.question_versions set created_at = now() - interval '2 hours'
where question_id = 'rls-check-minor-001' and version = 1;
insert into public.attempts (user_id, question_id, chosen, correct, chosen_text, created_at) values
  ('11111111-1111-1111-1111-111111111111', 'rls-check-minor-001', 'D', false, 'Warfrin', now() - interval '1 hour'),
  ('22222222-2222-2222-2222-222222222222', 'rls-check-minor-001', 'D', false, 'Warfarin', now());

set local role authenticated;

do $$
begin
  perform set_config('request.jwt.claims',
    '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
  if (select count(*) from public.answer_choice_counts_by_version('rls-check-minor-001')
      where (chosen_text, version, people) in (('Warfrin', 1, 1), ('Warfarin', 2, 1))) <> 2
     or (select count(*) from public.answer_choice_counts_by_version('rls-check-minor-001')) <> 2 then
    raise exception 'FAIL: answer_choice_counts_by_version() did not give each answer with its version';
  end if;
end $$;

-- Logged-out visitors can't call the new functions.
reset role;
set local role anon;

do $$
begin
  begin
    perform 1 from public.answer_choice_counts_by_version('rls-check-minor-001') limit 1;
    raise exception 'FAIL: a logged-out visitor can call answer_choice_counts_by_version()';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
  begin
    perform 1 from public.question_option_renames('rls-check-minor-001') limit 1;
    raise exception 'FAIL: a logged-out visitor can call question_option_renames()';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
end $$;

reset role;

-- ===========================================================================
-- Community quality (0010_community_quality.sql).
-- ===========================================================================

set local role authenticated;

do $$
begin
  -- D (not an admin) cannot set an override.
  perform set_config('request.jwt.claims',
    '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
  begin
    insert into public.question_moderation (question_id, keep_visible) values ('rls-check-question-001', true);
    raise exception 'FAIL: a non-admin set a moderation override';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;

  -- A (admin) can.
  perform set_config('request.jwt.claims',
    '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
  insert into public.question_moderation (question_id, keep_visible, updated_by)
  values ('rls-check-question-001', true, '11111111-1111-1111-1111-111111111111');
end $$;

-- Logged-out visitors can read rating totals, report counts and overrides, but not write.
reset role;
set local role anon;

do $$
begin
  if not exists (select 1 from public.question_rating_stats() where question_id = 'rls-check-question-001') then
    raise exception 'FAIL: a logged-out visitor cannot read rating totals';
  end if;
  if not exists (select 1 from public.question_open_reports() where question_id = 'rls-check-question-003') then
    raise exception 'FAIL: a logged-out visitor cannot read open-report counts';
  end if;
  if not exists (select 1 from public.question_moderation where question_id = 'rls-check-question-001') then
    raise exception 'FAIL: a logged-out visitor cannot read moderation overrides';
  end if;
  begin
    update public.question_moderation set keep_visible = false where question_id = 'rls-check-question-001';
    raise exception 'FAIL: a logged-out visitor changed an override';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
end $$;

reset role;

-- ===========================================================================
-- Question images (0011_question_images.sql). Rows are inserted directly to test
-- the upload rules; the transaction is rolled back, so no files are left behind.
-- ===========================================================================

do $$
declare
  b record;
begin
  select * into b from storage.buckets where id = 'question-images';
  if b.id is null or not b.public or b.file_size_limit is distinct from 1048576
     or not (b.allowed_mime_types @> array['image/jpeg', 'image/png', 'image/webp'])
     or array_length(b.allowed_mime_types, 1) <> 3 then
    raise exception 'FAIL: the question-images bucket is missing or has the wrong limits';
  end if;
end $$;

set local role authenticated;

do $$
begin
  perform set_config('request.jwt.claims',
    '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);

  -- B can add a file in B's own folder.
  begin
    insert into storage.objects (bucket_id, name)
    values ('question-images', '22222222-2222-2222-2222-222222222222/rlscheckimage001.png');
  exception when others then
    raise exception 'FAIL: a user could not upload into their own folder (%)', sqlerrm;
  end;

  -- B cannot add a file in A's folder, or outside any folder.
  begin
    insert into storage.objects (bucket_id, name)
    values ('question-images', '11111111-1111-1111-1111-111111111111/rlscheckimage002.png');
    raise exception 'FAIL: a user uploaded into someone else''s folder';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
  begin
    insert into storage.objects (bucket_id, name) values ('question-images', 'rlscheckimage003.png');
    raise exception 'FAIL: a user uploaded outside their own folder';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
end $$;

reset role;
set local role anon;

do $$
begin
  begin
    insert into storage.objects (bucket_id, name)
    values ('question-images', '22222222-2222-2222-2222-222222222222/rlscheckimage004.png');
    raise exception 'FAIL: a logged-out visitor uploaded an image';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
end $$;

reset role;

-- ===========================================================================
-- Image clean-up (0014_image_cleanup.sql). A file becomes deletable by anyone
-- signed in only once it was saved in a question and no current question uses it.
-- ===========================================================================

do $$
begin
  if (select count(*) from pg_policies
      where schemaname = 'storage' and tablename = 'objects' and cmd = 'DELETE'
        and policyname in ('Users delete question images no question uses', 'Admins delete any question image')) <> 2 then
    raise exception 'FAIL: the image clean-up delete rules are missing';
  end if;
end $$;

set local role authenticated;

do $$
declare
  img text := '22222222-2222-2222-2222-222222222222/rlscheckimage010.png';
  url text := 'https://example.supabase.co/storage/v1/object/public/question-images/' || img;
begin
  perform set_config('request.jwt.claims',
    '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);

  -- A file nobody has saved in a question (an upload in progress) can't be deleted by others.
  if public.question_image_deletable(img) then
    raise exception 'FAIL: an image never saved in a question counts as deletable';
  end if;

  -- Saved in a question: in use, so not deletable.
  perform public.save_question('rlscheck-image-001',
    jsonb_build_object('id', 'rlscheck-image-001', 'image', jsonb_build_object('url', url, 'alt', 'x')),
    'With an image', 'site');
  if public.question_image_deletable(img) then
    raise exception 'FAIL: an image a current question uses counts as deletable';
  end if;

  -- Replaced by a version without the image: now unused, so deletable.
  perform public.save_question('rlscheck-image-001',
    jsonb_build_object('id', 'rlscheck-image-001'), 'Removed the image', 'site');
  if not public.question_image_deletable(img) then
    raise exception 'FAIL: an image no question uses any more is not deletable';
  end if;
end $$;

reset role;
set local role anon;

do $$
begin
  begin
    perform public.question_image_deletable('x/y.png');
    raise exception 'FAIL: a logged-out visitor can call question_image_deletable()';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
end $$;

reset role;

-- ===========================================================================
-- Restore for all (0015_restore_for_all.sql). B, a plain user, restores a version.
-- ===========================================================================

set local role authenticated;

do $$
declare
  v integer;
begin
  perform set_config('request.jwt.claims',
    '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
  if not public.restore_available() then
    raise exception 'FAIL: restore_available() is not true';
  end if;

  -- rls-check-bank-001 has versions 1 ("first"), 2 ("second") and 3 (A's restore of 1).
  v := public.revert_question('rls-check-bank-001', 2, 'Restored the version from today');
  if v <> 4 or (select content->>'stem' from public.bank_questions where id = 'rls-check-bank-001') <> 'second' then
    raise exception 'FAIL: a signed-in non-admin could not restore a version (as a new version 4)';
  end if;
  if (select summary from public.question_history('rls-check-bank-001') where version = 4)
     is distinct from 'Restored the version from today' then
    raise exception 'FAIL: the restore summary was not recorded';
  end if;

  -- A restore of a version that doesn't exist is refused.
  begin
    perform public.revert_question('rls-check-bank-001', 99);
    raise exception 'FAIL: a restore of a missing version was accepted';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;

  -- Hiding is still admin-only.
  begin
    perform public.set_question_hidden('rls-check-bank-001', false);
    raise exception 'FAIL: a non-admin un-hid a question';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;

  -- The restore is credited to B (checked as A, the admin, who can read raw versions).
  perform set_config('request.jwt.claims',
    '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
  if (select editor_id from public.question_versions where question_id = 'rls-check-bank-001' and version = 4)
     is distinct from '22222222-2222-2222-2222-222222222222'::uuid then
    raise exception 'FAIL: the restore is not credited to the person who restored it';
  end if;
end $$;

reset role;
set local role anon;

do $$
begin
  begin
    perform public.revert_question('rls-check-bank-001', 1);
    raise exception 'FAIL: a logged-out visitor restored a version';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
end $$;

reset role;

-- ===========================================================================
-- Tag synonyms and merging (0016_tag_synonyms.sql). A is an admin, B a plain user.
-- ===========================================================================

set local role authenticated;

do $$
declare
  n integer;
begin
  -- A question in the database whose tags contain the old tag AND the new one.
  perform set_config('request.jwt.claims',
    '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
  perform public.save_question('rls-check-merge-001',
    '{"id": "rls-check-merge-001", "tags": ["af", "cardiovascular", "atrial-fibrillation"]}', 'Written');

  -- B (not an admin) can't merge.
  perform set_config('request.jwt.claims',
    '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
  begin
    perform public.merge_tag('af', 'atrial-fibrillation');
    raise exception 'FAIL: a non-admin merged tags';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;

  -- A merges, passing one question that's only in the files.
  perform set_config('request.jwt.claims',
    '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
  n := public.merge_tag('af', 'atrial-fibrillation',
    '[{"id": "rls-check-merge-file", "tags": ["atrial-fibrillation", "prescribing"]}]');
  if n <> 2 then
    raise exception 'FAIL: merge_tag() changed % questions, expected 2', n;
  end if;
  if (select content->'tags' from public.bank_questions where id = 'rls-check-merge-001')
     is distinct from '["atrial-fibrillation", "cardiovascular"]'::jsonb then
    raise exception 'FAIL: merging did not replace the tag (keeping order, without duplicates)';
  end if;
  if (select summary from public.question_history('rls-check-merge-001') where version = 2)
     is distinct from 'Merged tag af into atrial-fibrillation' then
    raise exception 'FAIL: merging did not save a new version with a summary';
  end if;
  if not exists (select 1 from public.bank_questions where id = 'rls-check-merge-file' and source = 'file') then
    raise exception 'FAIL: merging did not save the file-only question';
  end if;
  if (select to_tag from public.tag_synonyms where from_tag = 'af') is distinct from 'atrial-fibrillation' then
    raise exception 'FAIL: merging did not record the synonym';
  end if;

  -- needs-reference can't be merged, and direct writes to the synonyms are refused.
  begin
    perform public.merge_tag('needs-reference', 'atrial-fibrillation');
    raise exception 'FAIL: needs-reference was merged';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
  begin
    insert into public.tag_synonyms (from_tag, to_tag) values ('x', 'y');
    raise exception 'FAIL: a user wrote to tag_synonyms directly';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
end $$;

reset role;
set local role anon;

do $$
begin
  if not exists (select 1 from public.tag_synonyms where from_tag = 'af') then
    raise exception 'FAIL: a logged-out visitor cannot read tag synonyms';
  end if;
  begin
    perform public.merge_tag('cardiovascular', 'cardiology');
    raise exception 'FAIL: a logged-out visitor merged tags';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
end $$;

reset role;

-- ===========================================================================
-- Tag descriptions (0017_tag_descriptions.sql). B writes, D edits, C hits the limit.
-- ===========================================================================

set local role authenticated;

do $$
declare
  v integer;
begin
  perform set_config('request.jwt.claims',
    '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
  v := public.save_tag_description('rls-check-tag', 'First description');
  if v <> 1 then raise exception 'FAIL: a new tag description did not start at version 1'; end if;

  perform set_config('request.jwt.claims',
    '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
  v := public.save_tag_description('rls-check-tag', 'Better description');
  if v <> 2 or (select description from public.tag_descriptions where tag = 'rls-check-tag') <> 'Better description' then
    raise exception 'FAIL: another user could not improve a tag description';
  end if;
  if (select count(*) from public.tag_description_history('rls-check-tag')) <> 2 then
    raise exception 'FAIL: tag_description_history() did not return both versions';
  end if;
  if (select count(*) from public.tag_description_versions where tag = 'rls-check-tag') <> 0 then
    raise exception 'FAIL: a non-admin can read raw tag description versions';
  end if;

  begin
    perform public.save_tag_description('rls-check-tag', repeat('x', 301));
    raise exception 'FAIL: a description over 300 characters was accepted';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
  begin
    insert into public.tag_descriptions (tag, description) values ('rls-check-direct', 'x');
    raise exception 'FAIL: a user wrote to tag_descriptions directly';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;

  -- The hourly limit: C saves 30 times; the next is refused.
  perform set_config('request.jwt.claims',
    '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
  for i in 1..30 loop
    perform public.save_tag_description('rls-check-tag-2', 'Description ' || i);
  end loop;
  begin
    perform public.save_tag_description('rls-check-tag-2', 'One too many');
    raise exception 'FAIL: the hourly limit for tag descriptions was not applied';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
end $$;

reset role;
set local role anon;

do $$
begin
  if not exists (select 1 from public.tag_descriptions where tag = 'rls-check-tag') then
    raise exception 'FAIL: a logged-out visitor cannot read tag descriptions';
  end if;
  begin
    perform public.save_tag_description('rls-check-tag', 'Vandalism');
    raise exception 'FAIL: a logged-out visitor edited a tag description';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
end $$;

reset role;

-- ===========================================================================
-- Following tags was removed (0026_drop_tag_follows.sql): the table is gone.
-- ===========================================================================

do $$
begin
  if to_regclass('public.tag_follows') is not null then
    raise exception 'FAIL: tag_follows still exists (run 0026_drop_tag_follows.sql)';
  end if;
end $$;

-- ===========================================================================
-- Edit conflicts (0019_edit_conflicts.sql). E, a fresh user (the others have used
-- up much of their hourly save limit above), saves from out-of-date edit pages.
-- ===========================================================================

insert into auth.users (id, email) values ('55555555-5555-5555-5555-555555555555', 'rls-test-e@example.invalid');

set local role authenticated;

do $$
declare
  v integer;
  refused boolean;
begin
  perform set_config('request.jwt.claims',
    '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated"}', true);

  -- A question from the files with no saved version counts as version 0.
  v := public.save_question('rls-check-conflict-001', '{"id": "rls-check-conflict-001", "stem": "one"}',
                            'First edit of a file question', 'file', p_base_version => 0);
  if v <> 1 then
    raise exception 'FAIL: a first edit from version 0 was not saved as version 1';
  end if;

  -- A second edit page also opened at version 0 is now out of date.
  refused := false;
  begin
    perform public.save_question('rls-check-conflict-001', '{"id": "rls-check-conflict-001", "stem": "other"}',
                                 'Edit from an old page', 'file', p_base_version => 0);
  exception when sqlstate 'LM409' then
    refused := true;
  end;
  if not refused then
    raise exception 'FAIL: a save from an out-of-date edit page was not refused with LM409';
  end if;
  if (select content->>'stem' from public.bank_questions where id = 'rls-check-conflict-001') <> 'one'
     or (select count(*) from public.question_history('rls-check-conflict-001')) <> 1 then
    raise exception 'FAIL: a refused save changed the question or its history';
  end if;

  -- An up-to-date save goes through, and so does one without a base version (as before 0019).
  v := public.save_question('rls-check-conflict-001', '{"id": "rls-check-conflict-001", "stem": "two"}',
                            'Up to date', 'file', p_base_version => 1);
  if v <> 2 then
    raise exception 'FAIL: an up-to-date save was refused';
  end if;
  v := public.save_question('rls-check-conflict-001', '{"id": "rls-check-conflict-001", "stem": "three"}', 'No base');
  if v <> 3 then
    raise exception 'FAIL: a save without a base version was refused';
  end if;

  -- A base version from the future is out of date too.
  refused := false;
  begin
    perform public.save_question('rls-check-conflict-001', '{"id": "rls-check-conflict-001"}', 'x', 'file',
                                 p_base_version => 7);
  exception when sqlstate 'LM409' then
    refused := true;
  end;
  if not refused then
    raise exception 'FAIL: a save with a base version newer than the question was accepted';
  end if;

  -- Restores follow the same rule.
  refused := false;
  begin
    perform public.revert_question('rls-check-conflict-001', 1, 'Restore from an old page', 2);
  exception when sqlstate 'LM409' then
    refused := true;
  end;
  if not refused then
    raise exception 'FAIL: a restore from an out-of-date history page was not refused with LM409';
  end if;
  v := public.revert_question('rls-check-conflict-001', 1, 'Restore from an up-to-date page', 3);
  if v <> 4 or (select content->>'stem' from public.bank_questions where id = 'rls-check-conflict-001') <> 'one' then
    raise exception 'FAIL: an up-to-date restore was refused';
  end if;
  v := public.revert_question('rls-check-conflict-001', 2, 'Restore without a base version');
  if v <> 5 then
    raise exception 'FAIL: a restore without a base version was refused';
  end if;
end $$;

reset role;
set local role anon;

do $$
begin
  begin
    perform public.save_question('rls-check-conflict-002', '{"id": "rls-check-conflict-002"}', 'x', 'site', false, '[]', 0);
    raise exception 'FAIL: a logged-out visitor saved a question with a base version';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
end $$;

reset role;

-- ===========================================================================
-- Restore renames (0020_restore_renames.sql). E rewords an option in a minor edit,
-- then restores the version before it, recording the reverse rename.
-- ===========================================================================

set local role authenticated;

do $$
declare
  v integer;
  refused boolean;
begin
  perform set_config('request.jwt.claims',
    '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated"}', true);

  v := public.save_question('rls-check-renames-001',
    '{"id": "rls-check-renames-001", "options": {"A": "Aspirin", "B": "Heparin"}, "answer": "A"}', 'Written');
  v := public.save_question('rls-check-renames-001',
    '{"id": "rls-check-renames-001", "options": {"A": "Aspirin 300 mg", "B": "Heparin"}, "answer": "A"}',
    null, 'site', true, '[{"from": "Aspirin", "to": "Aspirin 300 mg"}]', 1);

  -- Renames must go from the live wording to the restored wording.
  refused := false;
  begin
    perform public.revert_question('rls-check-renames-001', 1, 'Bad renames', 2,
                                   '[{"from": "Aspirin", "to": "Aspirin 300 mg"}]');
  exception when others then
    refused := sqlerrm like 'Invalid option renames%';
  end;
  if not refused then
    raise exception 'FAIL: a restore with renames in the wrong direction was accepted';
  end if;

  v := public.revert_question('rls-check-renames-001', 1, 'Undo the minor edit', 2,
                              '[{"from": "Aspirin 300 mg", "to": "Aspirin"}]');
  if v <> 3 or (select content->'options'->>'A' from public.bank_questions where id = 'rls-check-renames-001') <> 'Aspirin' then
    raise exception 'FAIL: a restore with valid renames was refused';
  end if;
  if (select count(*) from public.question_option_renames('rls-check-renames-001')) <> 2
     or (select renames from public.question_option_renames('rls-check-renames-001') where version = 3)
        <> '[{"from": "Aspirin 300 mg", "to": "Aspirin"}]'::jsonb then
    raise exception 'FAIL: question_option_renames does not include the restore''s renames';
  end if;

  -- A restore without renames records none (as before).
  v := public.revert_question('rls-check-renames-001', 2, 'Redo', 3);
  if (select count(*) from public.question_option_renames('rls-check-renames-001')) <> 2 then
    raise exception 'FAIL: a restore without renames recorded some';
  end if;
end $$;

reset role;

-- ===========================================================================
-- Deleting questions (0021_delete_questions.sql). E is a plain user, A an admin.
-- The id belongs to no file or row: deletion works by id alone.
-- ===========================================================================

set local role authenticated;

do $$
declare
  refused boolean;
begin
  -- E (plain user) can't delete, undo, list or write directly.
  perform set_config('request.jwt.claims',
    '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated"}', true);
  refused := false;
  begin
    perform public.delete_question('rls-check-deleted-001', 'not allowed');
  exception when others then
    refused := sqlerrm like 'Only admins can delete questions%';
  end;
  if not refused then
    raise exception 'FAIL: a normal user deleted a question';
  end if;
  refused := false;
  begin
    insert into public.deleted_questions (question_id) values ('rls-check-deleted-001');
  exception when insufficient_privilege then
    refused := true;
  end;
  if not refused then
    raise exception 'FAIL: a normal user inserted into deleted_questions directly';
  end if;
  refused := false;
  begin
    perform * from public.deleted_question_list();
  exception when others then
    refused := sqlerrm like 'Only admins%';
  end;
  if not refused then
    raise exception 'FAIL: a normal user read who deleted questions';
  end if;

  -- A (admin) deletes a question with a reason.
  perform set_config('request.jwt.claims',
    '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
  perform public.delete_question('rls-check-deleted-001', '  Duplicate of another question  ');
  perform public.delete_question('rls-check-deleted-001', 'again'); -- deleting twice is harmless
  if (select count(*) from public.deleted_question_list()
      where question_id = 'rls-check-deleted-001' and reason = 'Duplicate of another question'
        and deleted_by_name = 'Test A') <> 1 then
    raise exception 'FAIL: an admin''s deletion was not recorded with its reason and name';
  end if;
  refused := false;
  begin
    perform public.delete_question('Not An Id');
  exception when others then
    refused := sqlerrm like 'Invalid question id%';
  end;
  if not refused then
    raise exception 'FAIL: delete_question accepted an invalid id';
  end if;

  -- E sees that it's deleted, but not who deleted it or why, and can't undo it.
  perform set_config('request.jwt.claims',
    '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated"}', true);
  if not exists (select 1 from public.deleted_questions where question_id = 'rls-check-deleted-001') then
    raise exception 'FAIL: a signed-in user cannot see which questions are deleted';
  end if;
  refused := false;
  begin
    perform reason from public.deleted_questions;
  exception when insufficient_privilege then
    refused := true;
  end;
  if not refused then
    raise exception 'FAIL: a normal user read deletion reasons';
  end if;
  refused := false;
  begin
    perform public.undelete_question('rls-check-deleted-001');
  exception when others then
    refused := sqlerrm like 'Only admins%';
  end;
  if not refused then
    raise exception 'FAIL: a normal user undid a deletion';
  end if;
end $$;

reset role;

-- Logged-out visitors can see deleted ids but not delete.
set local role anon;

do $$
declare
  refused boolean;
begin
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  if not exists (select 1 from public.deleted_questions where question_id = 'rls-check-deleted-001') then
    raise exception 'FAIL: logged-out visitors cannot see which questions are deleted';
  end if;
  refused := false;
  begin
    perform public.delete_question('rls-check-deleted-002');
  exception when insufficient_privilege then
    refused := true;
  end;
  if not refused then
    raise exception 'FAIL: a logged-out visitor could call delete_question';
  end if;
end $$;

reset role;

-- A undoes the deletion; undoing again is refused.
set local role authenticated;

do $$
declare
  refused boolean;
begin
  perform set_config('request.jwt.claims',
    '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
  perform public.undelete_question('rls-check-deleted-001');
  if exists (select 1 from public.deleted_questions where question_id = 'rls-check-deleted-001') then
    raise exception 'FAIL: undelete_question did not bring the question back';
  end if;
  refused := false;
  begin
    perform public.undelete_question('rls-check-deleted-001');
  exception when others then
    refused := sqlerrm like 'That question is not deleted%';
  end;
  if not refused then
    raise exception 'FAIL: undoing a deletion that does not exist was accepted';
  end if;
end $$;

reset role;

-- Feedback (0023_feedback.sql). B is a plain user, A an admin.
set local role authenticated;

do $$
declare
  refused boolean;
  changed integer;
begin
  perform set_config('request.jwt.claims',
    '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
  -- A signed-in sender's reply address is ignored: they're linked by account.
  perform public.submit_feedback('feature', '  rls-check: please add dark mode  ', 'b@example.invalid');
  if (select count(*) from public.feedback) <> 0 then
    raise exception 'FAIL: a normal user can read feedback';
  end if;
  update public.feedback set done = true;
  get diagnostics changed = row_count;
  if changed <> 0 then
    raise exception 'FAIL: a normal user can mark feedback done';
  end if;
  refused := false;
  begin
    insert into public.feedback (kind, message) values ('other', 'rls-check: direct insert');
  exception when insufficient_privilege then
    refused := true;
  end;
  if not refused then
    raise exception 'FAIL: feedback can be inserted without submit_feedback';
  end if;
  refused := false;
  begin
    perform public.submit_feedback('complaint', 'rls-check: bad kind');
  exception when others then
    refused := true;
  end;
  if not refused then
    raise exception 'FAIL: submit_feedback accepted an unknown kind';
  end if;
  -- Four more make five in the hour; the sixth is refused.
  for i in 1..4 loop
    perform public.submit_feedback('other', 'rls-check: message ' || i);
  end loop;
  refused := false;
  begin
    perform public.submit_feedback('other', 'rls-check: one too many');
  exception when others then
    refused := sqlerrm like 'Too much feedback%';
  end;
  if not refused then
    raise exception 'FAIL: the hourly feedback limit for a signed-in person was not applied';
  end if;
end $$;

reset role;
set local role anon;

do $$
declare
  refused boolean;
begin
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  perform public.submit_feedback('problem', 'rls-check: logged-out feedback', 'visitor@example.invalid');
  refused := false;
  begin
    perform 1 from public.feedback;
  exception when insufficient_privilege then
    refused := true;
  end;
  if not refused then
    raise exception 'FAIL: a logged-out visitor can read feedback';
  end if;
  refused := false;
  begin
    perform public.submit_feedback('problem', 'rls-check: bad address', 'not-an-email');
  exception when others then
    refused := true;
  end;
  if not refused then
    raise exception 'FAIL: submit_feedback accepted a reply address that is not an email address';
  end if;
end $$;

reset role;
set local role authenticated;

do $$
declare
  changed integer;
begin
  perform set_config('request.jwt.claims',
    '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
  if (select count(*) from public.feedback where message like 'rls-check:%') <> 6 then
    raise exception 'FAIL: an admin cannot read all feedback';
  end if;
  if exists (select 1 from public.feedback
             where user_id = '22222222-2222-2222-2222-222222222222' and reply_email is not null) then
    raise exception 'FAIL: a signed-in sender''s reply address was stored';
  end if;
  if not exists (select 1 from public.feedback
                 where user_id is null and reply_email = 'visitor@example.invalid'
                   and message = 'rls-check: logged-out feedback') then
    raise exception 'FAIL: logged-out feedback or its reply address was not stored';
  end if;
  if not exists (select 1 from public.feedback where message = 'rls-check: please add dark mode') then
    raise exception 'FAIL: feedback was not trimmed';
  end if;
  update public.feedback set done = true where message like 'rls-check:%';
  get diagnostics changed = row_count;
  if changed <> 6 then
    raise exception 'FAIL: an admin cannot mark feedback done';
  end if;
end $$;

reset role;

-- Deleting your own account (0024_delete_my_account.sql). I writes a question
-- credited by name (with an image credited the same way), answers, and sends
-- feedback, then deletes the account. B's question must be untouched.
insert into auth.users (id, email, raw_user_meta_data) values
  ('99999999-9999-9999-9999-999999999999', 'rls-test-i@example.invalid', '{"username":"Writer I"}');

set local role authenticated;

do $$
begin
  perform set_config('request.jwt.claims',
    '{"sub":"99999999-9999-9999-9999-999999999999","role":"authenticated"}', true);
  perform public.save_question('rls-check-delete-001',
    '{"id": "rls-check-delete-001", "stem": "one", "author": "Writer I",
      "image": {"path": "x.png", "alt": "x", "author": "Writer I", "licence": "CC BY-SA 4.0"}}', 'Written');
  perform public.save_question('rls-check-delete-001',
    '{"id": "rls-check-delete-001", "stem": "two", "author": "Writer I",
      "image": {"path": "x.png", "alt": "x", "author": "Someone Else", "licence": "CC BY-SA 4.0"}}', 'Edited');
  insert into public.attempts (question_id, chosen, correct) values ('rls-check-delete-001', 'A', true);
  perform public.submit_feedback('other', 'rls-check: before deleting');

  perform set_config('request.jwt.claims',
    '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
  perform public.save_question('rls-check-delete-002',
    '{"id": "rls-check-delete-002", "stem": "b", "author": "Writer I"}', 'Written');
end $$;

reset role;
set local role anon;

do $$
declare
  refused boolean := false;
begin
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  begin
    perform public.delete_my_account();
  exception when insufficient_privilege then
    refused := true;
  end;
  if not refused then
    raise exception 'FAIL: a logged-out visitor can call delete_my_account';
  end if;
end $$;

reset role;
set local role authenticated;

do $$
begin
  perform set_config('request.jwt.claims',
    '{"sub":"99999999-9999-9999-9999-999999999999","role":"authenticated"}', true);
  perform public.delete_my_account();
end $$;

reset role;

do $$
begin
  if exists (select 1 from auth.users where id = '99999999-9999-9999-9999-999999999999')
     or exists (select 1 from public.profiles where id = '99999999-9999-9999-9999-999999999999') then
    raise exception 'FAIL: delete_my_account did not delete the account and profile';
  end if;
  if exists (select 1 from public.attempts where user_id = '99999999-9999-9999-9999-999999999999')
     or exists (select 1 from public.feedback where user_id = '99999999-9999-9999-9999-999999999999') then
    raise exception 'FAIL: answers or feedback survived account deletion';
  end if;
  if (select content->>'author' from public.bank_questions where id = 'rls-check-delete-001') <> 'Anonymous'
     or (select created_by from public.bank_questions where id = 'rls-check-delete-001') is not null then
    raise exception 'FAIL: a deleted writer''s question is still credited or linked to them';
  end if;
  if (select content#>>'{image,author}' from public.bank_questions where id = 'rls-check-delete-001') <> 'Someone Else' then
    raise exception 'FAIL: an image credited to someone else was changed';
  end if;
  if exists (select 1 from public.question_versions
             where question_id = 'rls-check-delete-001' and content->>'author' <> 'Anonymous') then
    raise exception 'FAIL: an old version still credits the deleted writer';
  end if;
  if (select content#>>'{image,author}' from public.question_versions
      where question_id = 'rls-check-delete-001' and version = 1) <> 'Anonymous' then
    raise exception 'FAIL: an image credited to the deleted writer was not changed';
  end if;
  if exists (select 1 from public.question_versions
             where question_id = 'rls-check-delete-001' and editor_id is not null) then
    raise exception 'FAIL: a deleted writer''s edits are still linked to them';
  end if;
  if (select content->>'author' from public.bank_questions where id = 'rls-check-delete-002') <> 'Writer I' then
    raise exception 'FAIL: deleting an account changed someone else''s question';
  end if;
end $$;

-- The last admin can't delete their own account. Make A the only admin for this
-- check (rolled back at the end; the role guard allows the SQL Editor's own role).
update public.profiles set role = 'user'
where role = 'admin' and id <> '11111111-1111-1111-1111-111111111111';

set local role authenticated;

do $$
declare
  refused boolean := false;
begin
  perform set_config('request.jwt.claims',
    '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
  begin
    perform public.delete_my_account();
  exception when others then
    refused := sqlerrm like 'You are the only admin%';
  end;
  if not refused then
    raise exception 'FAIL: the last admin could delete their own account';
  end if;
end $$;

reset role;

-- Suspending abusive users (0025_suspend_users.sql). A is the only admin here
-- (from the check above). J writes a question, is suspended by A, and then can't
-- write anything public, but can still practise; unsuspended, J can write again.
insert into auth.users (id, email, raw_user_meta_data) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'rls-test-j@example.invalid', '{"username":"Writer J"}');

set local role authenticated;

do $$
declare
  refused boolean;
begin
  perform set_config('request.jwt.claims',
    '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
  perform public.save_question('rls-check-suspend-001',
    '{"id": "rls-check-suspend-001", "stem": "one", "author": "Writer J"}', 'Written');
  perform public.save_question('rls-check-suspend-001',
    '{"id": "rls-check-suspend-001", "stem": "two", "author": "Writer J"}', 'Edited');

  -- J can't unsuspend or suspend anyone, or set the column directly.
  refused := false;
  begin
    perform public.set_user_suspended('22222222-2222-2222-2222-222222222222', true);
  exception when others then
    refused := sqlerrm like 'Only admins%';
  end;
  if not refused then
    raise exception 'FAIL: a non-admin could suspend someone';
  end if;
  refused := false;
  begin
    update public.profiles set suspended_at = now() where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  exception when others then
    refused := sqlerrm like 'Use set_user_suspended%';
  end;
  if not refused then
    raise exception 'FAIL: a user could set suspended_at directly';
  end if;

  -- A (admin) can't suspend themselves, but can suspend J.
  perform set_config('request.jwt.claims',
    '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
  refused := false;
  begin
    perform public.set_user_suspended('11111111-1111-1111-1111-111111111111', true);
  exception when others then
    refused := sqlerrm like 'You can''t suspend yourself%';
  end;
  if not refused then
    raise exception 'FAIL: an admin could suspend themselves';
  end if;
  perform public.set_user_suspended('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', true);
end $$;

reset role;

do $$
begin
  if (select suspended_at from public.profiles where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') is null then
    raise exception 'FAIL: set_user_suspended did not suspend J';
  end if;
end $$;

-- Admins can't be suspended: make B an admin for a moment.
update public.profiles set role = 'admin' where id = '22222222-2222-2222-2222-222222222222';

set local role authenticated;

do $$
declare
  refused boolean := false;
begin
  perform set_config('request.jwt.claims',
    '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
  begin
    perform public.set_user_suspended('22222222-2222-2222-2222-222222222222', true);
  exception when others then
    refused := sqlerrm like 'Admins can''t be suspended%';
  end;
  if not refused then
    raise exception 'FAIL: an admin could be suspended';
  end if;
  -- A suspended person can't be made an admin.
  refused := false;
  begin
    update public.profiles set role = 'admin' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  exception when others then
    refused := sqlerrm like 'A suspended account can''t be an admin%';
  end;
  if not refused then
    raise exception 'FAIL: a suspended person could be made an admin';
  end if;
end $$;

reset role;
update public.profiles set role = 'user' where id = '22222222-2222-2222-2222-222222222222';
set local role authenticated;

-- Suspended J: every public write is refused with SQLSTATE LMSUS.
do $$
begin
  perform set_config('request.jwt.claims',
    '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);

  begin
    perform public.save_question('rls-check-suspend-002',
      '{"id": "rls-check-suspend-002", "stem": "new", "author": "Writer J"}', 'Written');
    raise exception 'FAIL: a suspended user could write a question';
  exception when sqlstate 'LMSUS' then null;
  end;
  begin
    perform public.save_question('rls-check-suspend-001',
      '{"id": "rls-check-suspend-001", "stem": "vandal", "author": "Writer J"}', 'Edited');
    raise exception 'FAIL: a suspended user could edit a question';
  exception when sqlstate 'LMSUS' then null;
  end;
  begin
    perform public.revert_question('rls-check-suspend-001', 1, 'Restore while suspended');
    raise exception 'FAIL: a suspended user could restore a version';
  exception when sqlstate 'LMSUS' then null;
  end;
  begin
    insert into public.ratings (question_id, stars) values ('rls-check-suspend-001', 5);
    raise exception 'FAIL: a suspended user could rate a question';
  exception when sqlstate 'LMSUS' then null;
  end;
  begin
    insert into public.difficulty_votes (question_id, level) values ('rls-check-suspend-001', 3);
    raise exception 'FAIL: a suspended user could vote on difficulty';
  exception when sqlstate 'LMSUS' then null;
  end;
  begin
    insert into public.reports (question_id, reason, details) values ('rls-check-suspend-001', 'other', 'x');
    raise exception 'FAIL: a suspended user could send an error report';
  exception when sqlstate 'LMSUS' then null;
  end;
  begin
    perform public.submit_feedback('other', 'rls-check: while suspended');
    raise exception 'FAIL: a suspended user could send feedback';
  exception when sqlstate 'LMSUS' then null;
  end;
  begin
    perform public.save_tag_description('rls-check-suspend-tag', 'Vandalism');
    raise exception 'FAIL: a suspended user could edit a tag description';
  exception when sqlstate 'LMSUS' then null;
  end;
  begin
    update public.profiles set display_name = 'Vandal' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
    raise exception 'FAIL: a suspended user could change their username';
  exception when sqlstate 'LMSUS' then null;
  end;
  begin
    insert into storage.objects (bucket_id, name)
    values ('question-images', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/rlschecksuspended.png');
    raise exception 'FAIL: a suspended user could upload an image';
  exception when insufficient_privilege then null;
  end;

  -- Practising still works, and J can see that they're suspended.
  insert into public.attempts (question_id, chosen, correct) values ('rls-check-suspend-001', 'A', true);
  if not public.is_suspended() then
    raise exception 'FAIL: is_suspended() is false for a suspended user';
  end if;

  -- Another user isn't affected.
  perform set_config('request.jwt.claims',
    '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
  if public.is_suspended() then
    raise exception 'FAIL: is_suspended() is true for someone who isn''t suspended';
  end if;
  insert into public.ratings (question_id, stars) values ('rls-check-suspend-001', 4);

  -- A unsuspends J, and J can write again.
  perform set_config('request.jwt.claims',
    '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
  perform public.set_user_suspended('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', false);
  perform set_config('request.jwt.claims',
    '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
  perform public.save_question('rls-check-suspend-003',
    '{"id": "rls-check-suspend-003", "stem": "back", "author": "Writer J"}', 'Written');
end $$;

reset role;
set local role anon;

do $$
declare
  refused boolean := false;
begin
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  begin
    perform public.set_user_suspended('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', true);
  exception when insufficient_privilege then
    refused := true;
  end;
  if not refused then
    raise exception 'FAIL: a logged-out visitor can call set_user_suspended';
  end if;
end $$;

reset role;

-- ===========================================================================
-- Unique usernames (0027_unique_usernames.sql). B takes a name; D can't take it
-- in other capitals; username_available says so, to anyone, without listing names.
-- ===========================================================================

set local role authenticated;

do $$
begin
  perform set_config('request.jwt.claims',
    '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
  update public.profiles set display_name = 'Rls Check Name' where id = '22222222-2222-2222-2222-222222222222';
  if not public.username_available('rls check name') then
    raise exception 'FAIL: a person''s own username shows as taken to them';
  end if;

  perform set_config('request.jwt.claims',
    '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
  if public.username_available('  RLS CHECK NAME ') then
    raise exception 'FAIL: username_available says a taken name (other capitals) is free';
  end if;
  begin
    update public.profiles set display_name = 'rls check name' where id = '44444444-4444-4444-4444-444444444444';
    raise exception 'FAIL: two accounts can have the same username';
  exception when unique_violation then
    null;
  end;
end $$;

reset role;
set local role anon;

do $$
begin
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  if public.username_available('Rls Check Name') then
    raise exception 'FAIL: the sign-up check (logged out) says a taken name is free';
  end if;
  if not public.username_available('rls-check-unused-name') then
    raise exception 'FAIL: the sign-up check says an unused name is taken';
  end if;
end $$;

reset role;

-- A sign-up asking for a taken name still succeeds, without the name.
insert into auth.users (id, email, raw_user_meta_data)
values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'rls-check-k@example.invalid', '{"username": "RLS check name"}');

do $$
begin
  if (select display_name from public.profiles where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb') is not null then
    raise exception 'FAIL: sign-up gave a new account a username someone else has';
  end if;
end $$;

-- ===========================================================================
-- Different questions answered (0028_answered_question_count.sql). L answers one
-- question twice and another once: 2 questions. Only your own answers count.
-- ===========================================================================

insert into auth.users (id, email) values ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'rls-check-l@example.invalid');

set local role authenticated;

do $$
begin
  perform set_config('request.jwt.claims',
    '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
  insert into public.attempts (question_id, chosen, correct) values ('rls-check-count-001', 'A', false);
  insert into public.attempts (question_id, chosen, correct) values ('rls-check-count-001', 'B', true);
  insert into public.attempts (question_id, chosen, correct) values ('rls-check-count-002', 'A', true);
  if public.my_answered_question_count() <> 2 then
    raise exception 'FAIL: my_answered_question_count() gave %, expected 2', public.my_answered_question_count();
  end if;
end $$;

reset role;
set local role anon;

do $$
declare
  refused boolean := false;
begin
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  begin
    perform public.my_answered_question_count();
  exception when insufficient_privilege then
    refused := true;
  end;
  if not refused then
    raise exception 'FAIL: a logged-out visitor can call my_answered_question_count';
  end if;
end $$;

reset role;

-- Comments on questions (0029_question_comments.sql). A is an admin, B a plain
-- user, C (33333333) a reviewer.
set local role authenticated;

do $$
declare
  refused boolean;
  b_comment bigint;
  a_comment bigint;
  c_comment bigint;
begin
  perform set_config('request.jwt.claims',
    '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
  b_comment := public.add_question_comment('rls-check-comment-001', '  rls-check: B says hi  ');
  if (select body from public.question_comments_for('rls-check-comment-001') where id = b_comment)
     is distinct from 'rls-check: B says hi' then
    raise exception 'FAIL: add_question_comment did not save the tidied comment';
  end if;
  if not (select mine and can_delete from public.question_comments_for('rls-check-comment-001') where id = b_comment) then
    raise exception 'FAIL: a writer cannot delete their own comment';
  end if;
  refused := false;
  begin
    perform count(*) from public.question_comments;
  exception when insufficient_privilege then
    refused := true;
  end;
  if not refused then
    raise exception 'FAIL: the comments table can be read directly';
  end if;
  refused := false;
  begin
    insert into public.question_comments (question_id, user_id, body)
    values ('rls-check-comment-001', '22222222-2222-2222-2222-222222222222', 'rls-check: direct');
  exception when insufficient_privilege then
    refused := true;
  end;
  if not refused then
    raise exception 'FAIL: comments can be inserted without add_question_comment';
  end if;
  refused := false;
  begin
    perform public.add_question_comment('rls-check-comment-001', '   ');
  exception when others then
    refused := true;
  end;
  if not refused then
    raise exception 'FAIL: an empty comment was accepted';
  end if;

  -- The admin's comment: B can't delete it; the reviewer can delete B's.
  perform set_config('request.jwt.claims',
    '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
  a_comment := public.add_question_comment('rls-check-comment-001', 'rls-check: A replies');
  perform set_config('request.jwt.claims',
    '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
  if (select can_delete from public.question_comments_for('rls-check-comment-001') where id = a_comment) then
    raise exception 'FAIL: a plain user is offered deleting someone else''s comment';
  end if;
  refused := false;
  begin
    perform public.delete_question_comment(a_comment);
  exception when others then
    refused := true;
  end;
  if not refused then
    raise exception 'FAIL: a plain user deleted someone else''s comment';
  end if;
  perform set_config('request.jwt.claims',
    '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
  c_comment := public.add_question_comment('rls-check-comment-001', 'rls-check: C too');
  perform public.delete_question_comment(b_comment);
  if exists (select 1 from public.question_comments_for('rls-check-comment-001') where id = b_comment) then
    raise exception 'FAIL: a reviewer could not delete a comment';
  end if;
  -- 19 more make 20 in the hour for C; the next is refused.
  for i in 1..19 loop
    perform public.add_question_comment('rls-check-comment-002', 'rls-check: comment ' || i);
  end loop;
  refused := false;
  begin
    perform public.add_question_comment('rls-check-comment-002', 'rls-check: one too many');
  exception when others then
    refused := sqlerrm like 'You''ve written a lot of comments%';
  end;
  if not refused then
    raise exception 'FAIL: the hourly comment limit was not applied';
  end if;
end $$;

reset role;
set local role anon;

do $$
declare
  refused boolean := false;
begin
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  begin
    perform public.question_comments_for('rls-check-comment-001');
  exception when insufficient_privilege then
    refused := true;
  end;
  if not refused then
    raise exception 'FAIL: a logged-out visitor can read comments';
  end if;
end $$;

reset role;

-- The "write a question" setting (0030_write_prompt_setting.sql): people change their own, not anyone else's.
set local role authenticated;

do $$
declare
  changed integer;
begin
  perform set_config('request.jwt.claims',
    '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
  update public.profiles set write_prompts = false where id = '22222222-2222-2222-2222-222222222222';
  if (select write_prompts from public.profiles where id = '22222222-2222-2222-2222-222222222222') then
    raise exception 'FAIL: a person cannot turn off their own write prompts';
  end if;
  update public.profiles set write_prompts = false where id = '33333333-3333-3333-3333-333333333333';
  get diagnostics changed = row_count;
  if changed <> 0 then
    raise exception 'FAIL: a person changed someone else''s write prompt setting';
  end if;
end $$;

reset role;

-- Vandalism flags (0031_edit_flags.sql). B is a plain user, A an admin.
set local role authenticated;

do $$
declare
  refused boolean;
begin
  perform set_config('request.jwt.claims',
    '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
  perform public.flag_edit('rls-check-bank-001', 1);
  perform public.flag_edit('rls-check-bank-001', 1); -- again: no error, still one flag
  if (select count(*) from public.my_edit_flags('rls-check-bank-001')) <> 1 then
    raise exception 'FAIL: my_edit_flags does not show the one flag';
  end if;
  refused := false;
  begin
    perform count(*) from public.edit_flags;
  exception when insufficient_privilege then
    refused := true;
  end;
  if not refused then
    raise exception 'FAIL: the edit_flags table can be read directly';
  end if;
  refused := false;
  begin
    perform * from public.flagged_edits();
  exception when others then
    refused := sqlerrm like 'Only admins%';
  end;
  if not refused then
    raise exception 'FAIL: a plain user can list flagged edits';
  end if;
  refused := false;
  begin
    perform public.flag_edit('rls-check-bank-001', 999);
  exception when others then
    refused := true;
  end;
  if not refused then
    raise exception 'FAIL: a version that does not exist was flagged';
  end if;

  perform set_config('request.jwt.claims',
    '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
  if not exists (select 1 from public.flagged_edits() where question_id = 'rls-check-bank-001' and version = 1 and flags = 1) then
    raise exception 'FAIL: an admin does not see the flagged edit, counted once';
  end if;
  perform public.clear_edit_flags('rls-check-bank-001', 1);
  if exists (select 1 from public.flagged_edits() where question_id = 'rls-check-bank-001') then
    raise exception 'FAIL: clear_edit_flags did not clear the flags';
  end if;
end $$;

reset role;

-- Deleting an account directly, as from the Supabase dashboard (0032_anonymise_on_delete.sql).
-- M writes a question credited by name; the account is deleted without delete_my_account.
insert into auth.users (id, email, raw_user_meta_data) values
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'rls-check-m@example.invalid', '{"username":"Writer M"}');

set local role authenticated;

do $$
begin
  perform set_config('request.jwt.claims',
    '{"sub":"dddddddd-dddd-dddd-dddd-dddddddddddd","role":"authenticated"}', true);
  perform public.save_question('rls-check-delete-003',
    '{"id": "rls-check-delete-003", "stem": "m", "author": "Writer M",
      "image": {"path": "m.png", "alt": "m", "author": "Writer M", "licence": "CC BY-SA 4.0"}}', 'Written');
end $$;

reset role;

delete from auth.users where id = 'dddddddd-dddd-dddd-dddd-dddddddddddd';

do $$
begin
  if (select content->>'author' from public.bank_questions where id = 'rls-check-delete-003') <> 'Anonymous'
     or (select content#>>'{image,author}' from public.bank_questions where id = 'rls-check-delete-003') <> 'Anonymous' then
    raise exception 'FAIL: deleting an account directly left its name on its question';
  end if;
  if exists (select 1 from public.question_versions
             where question_id = 'rls-check-delete-003' and content->>'author' <> 'Anonymous') then
    raise exception 'FAIL: deleting an account directly left its name on a stored version';
  end if;
  if (select content->>'author' from public.bank_questions where id = 'rls-check-delete-002') <> 'Writer I' then
    raise exception 'FAIL: deleting an account directly changed someone else''s question';
  end if;
end $$;

-- Download my data (0033_my_data.sql): only the caller's own data; logged-out visitors refused.
set local role authenticated;

do $$
declare
  d jsonb;
begin
  perform set_config('request.jwt.claims',
    '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
  d := public.my_data();
  if d #>> '{account,id}' <> '22222222-2222-2222-2222-222222222222' then
    raise exception 'FAIL: my_data returned someone else''s account';
  end if;
  if jsonb_array_length(d -> 'answers')
     <> (select count(*) from public.attempts where user_id = '22222222-2222-2222-2222-222222222222') then
    raise exception 'FAIL: my_data answers are not exactly the caller''s own';
  end if;
  if not (d ? 'comments' and d ? 'feedback' and d ? 'vandalism_flags' and d ? 'question_edits'
          and d ? 'questions_written' and d ? 'error_reports' and d ? 'ratings' and d ? 'uploaded_images') then
    raise exception 'FAIL: my_data is missing a section';
  end if;
end $$;

reset role;
set local role anon;

do $$
declare
  refused boolean := false;
begin
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  begin
    perform public.my_data();
  exception when insufficient_privilege then
    refused := true;
  end;
  if not refused then
    raise exception 'FAIL: a logged-out visitor can call my_data';
  end if;
end $$;

reset role;

-- The sign-up limit (0034_no_email_signups.sql) was removed again by 0035: the table is gone.
do $$
begin
  if to_regclass('public.no_email_signups') is not null then
    raise exception 'FAIL: the no_email_signups table still exists (run 0035_drop_no_email_signup_limit.sql)';
  end if;
end $$;

-- Drafts (0036_question_drafts.sql): private to their writer, capped at 50, in my_data.
set local role authenticated;

do $$
declare
  mine uuid;
  n int;
  refused boolean := false;
  d jsonb;
begin
  -- The writer (user 2) saves a draft.
  perform set_config('request.jwt.claims',
    '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
  insert into public.question_drafts (content) values ('{"stem":"RLS check draft"}') returning id into mine;
  if (select user_id from public.question_drafts where id = mine) <> '22222222-2222-2222-2222-222222222222' then
    raise exception 'FAIL: a draft was not saved as its writer''s';
  end if;
  -- Changing the owner on update is ignored.
  update public.question_drafts set user_id = '11111111-1111-1111-1111-111111111111' where id = mine;
  if (select user_id from public.question_drafts where id = mine) <> '22222222-2222-2222-2222-222222222222' then
    raise exception 'FAIL: a draft could be handed to someone else';
  end if;
  d := public.my_data();
  if not (d ? 'question_drafts') or jsonb_array_length(d -> 'question_drafts') <> 1 then
    raise exception 'FAIL: my_data does not list the caller''s drafts';
  end if;

  -- Someone else (user 1) can't see, change or delete it, or save a draft as user 2.
  perform set_config('request.jwt.claims',
    '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
  if exists (select 1 from public.question_drafts where id = mine) then
    raise exception 'FAIL: someone else can read a draft';
  end if;
  update public.question_drafts set content = '{"stem":"changed"}' where id = mine;
  delete from public.question_drafts where id = mine;
  begin
    insert into public.question_drafts (user_id, content)
      values ('22222222-2222-2222-2222-222222222222', '{"stem":"forged"}');
  exception when insufficient_privilege then
    refused := true;
  end;
  if not refused then
    raise exception 'FAIL: someone can save a draft as another person';
  end if;
  if jsonb_array_length(public.my_data() -> 'question_drafts') <> 0 then
    raise exception 'FAIL: my_data lists someone else''s drafts';
  end if;

  -- Back as the writer: the draft is untouched, and the 51st draft is refused.
  perform set_config('request.jwt.claims',
    '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
  if (select content->>'stem' from public.question_drafts where id = mine) <> 'RLS check draft' then
    raise exception 'FAIL: someone else changed or deleted a draft';
  end if;
  insert into public.question_drafts (content)
    select '{"stem":"filler"}'::jsonb from generate_series(1, 49);
  refused := false;
  begin
    insert into public.question_drafts (content) values ('{"stem":"one too many"}');
  exception when others then
    refused := sqlerrm like '%up to 50 drafts%';
  end;
  if not refused then
    raise exception 'FAIL: more than 50 drafts can be saved';
  end if;
  select count(*) into n from public.question_drafts;
  if n <> 50 then
    raise exception 'FAIL: expected 50 drafts, found %', n;
  end if;
end $$;

reset role;
set local role anon;

do $$
declare
  refused boolean := false;
begin
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  begin
    perform 1 from public.question_drafts limit 1;
  exception when insufficient_privilege then
    refused := true;
  end;
  if not refused then
    raise exception 'FAIL: a logged-out visitor can read drafts';
  end if;
end $$;

reset role;

-- Default exam (0037_default_exam.sql): people set only their own, only to a valid code.
set local role authenticated;

do $$
declare
  refused boolean := false;
begin
  perform set_config('request.jwt.claims',
    '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
  update public.profiles set default_exam = 'PLAB' where id = '22222222-2222-2222-2222-222222222222';
  if (select default_exam from public.profiles where id = '22222222-2222-2222-2222-222222222222') is distinct from 'PLAB' then
    raise exception 'FAIL: people can''t save their own default exam';
  end if;
  if public.my_data() #>> '{account,default_exam}' is distinct from 'PLAB' then
    raise exception 'FAIL: my_data leaves out the default exam';
  end if;
  begin
    update public.profiles set default_exam = 'not an exam' where id = '22222222-2222-2222-2222-222222222222';
  exception when check_violation then
    refused := true;
  end;
  if not refused then
    raise exception 'FAIL: a default exam that isn''t an exam code can be saved';
  end if;
  update public.profiles set default_exam = 'any' where id = '11111111-1111-1111-1111-111111111111';
  if (select default_exam from public.profiles where id = '11111111-1111-1111-1111-111111111111') is not distinct from 'any' then
    raise exception 'FAIL: someone changed another person''s default exam';
  end if;
end $$;

reset role;

-- Only reached if every check above passed.
select 'ALL CHECKS PASSED' as result;

-- Undo everything above.
rollback;
