-- 0026_drop_tag_follows.sql
-- Remove following tags (tasks 33.1 and 33.13).
--
-- The insert policy from 0018 counted the user's rows in tag_follows itself to cap
-- follows at 50. A policy that reads its own table makes Postgres stop with
-- "42P17: infinite recursion detected in policy for relation tag_follows", so
-- following never worked and rls_check.sql stopped there. The owner decided the
-- feature isn't needed, so the table goes rather than being fixed. Nothing else
-- refers to it (accounts deleted by delete_my_account lost their rows by cascade).
--
-- Safe to run more than once. Run after 0025.

drop table if exists public.tag_follows;
