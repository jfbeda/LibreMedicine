-- 0030_write_prompt_setting.sql
-- A setting to turn off the note every 20 different questions asking people to write
-- one (task 39.3). The donation note every 100 can't be turned off.
--
--   * profiles.write_prompts: true (show the note) unless the person turns it off on
--     the Account page. People update their own profile already (0001's policy), and
--     suspended accounts may change it too: it affects nobody else (0025 only guards
--     the username).
--
-- Run after 0029.

alter table public.profiles add column write_prompts boolean not null default true;

comment on column public.profiles.write_prompts is
  'Show the "write a question" note every 20 different questions (Account page setting, 39.3).';
