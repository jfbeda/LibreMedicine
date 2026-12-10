-- 0035_drop_no_email_signup_limit.sql
-- Removes the hourly limit on sign-ups without an email (0034), at the owner's request
-- (10 Dec 2026): misuse is dealt with afterwards by suspending accounts, and a
-- determined vandal wouldn't be stopped by it anyway. Dropping the table also removes
-- the hashed network addresses it kept.

drop function if exists public.claim_no_email_signup(text);
drop table if exists public.no_email_signups;
