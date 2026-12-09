-- 0029_question_comments.sql
-- A comments board under each question, opened after answering (task 37.3).
--
--   * Signed-in people read and write comments; logged-out visitors see none.
--   * Nobody reads or writes the table directly: question_comments_for() lists a
--     question's comments with each writer's username (never their id or email),
--     add_question_comment() adds one, delete_question_comment() removes one.
--   * Writers can delete their own comments; reviewers and admins can delete anyone's.
--   * 20 comments an hour per person, so the board can't be flooded.
--   * A suspended account can't comment (the same trigger as 0025).
--   * Deleting an account deletes its comments.
--   * question_id is not a foreign key: questions that exist only as files in the
--     repository have no bank_questions row. The site checks the question exists
--     before adding a comment; comments on a deleted question are simply never shown.
--
-- Run after 0028.

create table public.question_comments (
  id          bigint generated always as identity primary key,
  question_id text not null check (question_id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(question_id) <= 80),
  user_id     uuid not null references auth.users (id) on delete cascade,
  body        text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at  timestamptz not null default now()
);

comment on table public.question_comments is
  'Comments on questions. Read and written only through question_comments_for(), add_question_comment() and delete_question_comment().';

create index question_comments_question on public.question_comments (question_id, created_at);
create index question_comments_user_recent on public.question_comments (user_id, created_at);

alter table public.question_comments enable row level security;
revoke all on public.question_comments from anon, authenticated;
-- No policies: with RLS on and no grants, only the functions below (SECURITY DEFINER) reach it.

create trigger question_comments_refuse_suspended before insert on public.question_comments
  for each row execute function public.refuse_suspended_writes();

-- ---------------------------------------------------------------------------
-- A question's comments, oldest first, with the writer's username ("A user" if
-- they haven't set one), and whether the caller may delete each one.
-- ---------------------------------------------------------------------------

create or replace function public.question_comments_for(p_question_id text)
returns table (id bigint, body text, created_at timestamptz, author_name text, mine boolean, can_delete boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.body, c.created_at,
         coalesce(nullif(btrim(p.display_name), ''), 'A user'),
         c.user_id = auth.uid(),
         c.user_id = auth.uid() or public.is_reviewer()
  from public.question_comments c
  left join public.profiles p on p.id = c.user_id
  where c.question_id = p_question_id
    and auth.uid() is not null
  order by c.created_at, c.id;
$$;

revoke all on function public.question_comments_for(text) from public, anon;
grant execute on function public.question_comments_for(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Add a comment as the signed-in person. Returns the new comment's id.
-- ---------------------------------------------------------------------------

create or replace function public.add_question_comment(p_question_id text, p_body text)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  body_ text := btrim(coalesce(p_body, ''));
  new_id bigint;
begin
  if uid is null then
    raise exception 'Please log in again.';
  end if;
  if char_length(body_) < 1 then
    raise exception 'Write your comment first.';
  end if;
  if char_length(body_) > 2000 then
    raise exception 'Keep your comment under 2000 characters.';
  end if;
  if p_question_id is null or p_question_id !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(p_question_id) > 80 then
    raise exception 'That question no longer exists.';
  end if;
  if (select count(*) from public.question_comments c
      where c.user_id = uid and c.created_at > now() - interval '1 hour') >= 20 then
    raise exception 'You''ve written a lot of comments in the last hour. Please wait a little and try again.';
  end if;

  insert into public.question_comments (question_id, user_id, body)
  values (p_question_id, uid, body_)
  returning id into new_id;
  return new_id;
end;
$$;

revoke all on function public.add_question_comment(text, text) from public, anon;
grant execute on function public.add_question_comment(text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Delete a comment: your own, or anyone's if you're a reviewer or admin.
-- ---------------------------------------------------------------------------

create or replace function public.delete_question_comment(p_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner_ uuid;
begin
  if auth.uid() is null then
    raise exception 'Please log in again.';
  end if;
  select c.user_id into owner_ from public.question_comments c where c.id = p_id;
  if not found then
    return; -- already gone
  end if;
  if owner_ <> auth.uid() and not public.is_reviewer() then
    raise exception 'You can only delete your own comments.';
  end if;
  delete from public.question_comments c where c.id = p_id;
end;
$$;

revoke all on function public.delete_question_comment(bigint) from public, anon;
grant execute on function public.delete_question_comment(bigint) to authenticated;
