-- 0023_feedback.sql
-- Feedback from the footer's "Feedback" page: feature requests, problems, anything else (task 26.7).
--
--   * Anyone can send feedback, signed in or not, but only through submit_feedback().
--     Nobody can read it except admins, who can also tick it off as done.
--   * Signed-in senders are linked by their account (no reply address is stored;
--     admins see the account's email on the People page). Logged-out senders may leave
--     an optional reply address.
--   * Rate limits, so the form can't be used to flood the table: 5 messages an hour
--     per signed-in person, and 30 an hour in total from logged-out visitors (IP
--     addresses aren't stored, so they can't be limited one by one).
--   * Deleting an account deletes the feedback it sent.
--
-- NOTE: not yet run against the owner's database (see BLOCKERS.md).

create table public.feedback (
  id          bigint generated always as identity primary key,
  kind        text not null check (kind in ('feature', 'problem', 'other')),
  message     text not null check (char_length(btrim(message)) between 1 and 2000),
  reply_email text check (
    reply_email is null
    or (char_length(reply_email) <= 254 and reply_email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')
  ),
  user_id     uuid references auth.users (id) on delete cascade,
  done        boolean not null default false,
  created_at  timestamptz not null default now()
);

comment on table public.feedback is
  'Feedback sent from the Feedback page. Written only by submit_feedback(); readable only by admins.';

create index feedback_created_at on public.feedback (created_at desc);
create index feedback_user_recent on public.feedback (user_id, created_at);

alter table public.feedback enable row level security;

revoke all on public.feedback from anon, authenticated;
grant select on public.feedback to authenticated;
grant update (done) on public.feedback to authenticated;

create policy "Admins can read feedback"
  on public.feedback
  for select
  to authenticated
  using (public.is_admin());

create policy "Admins can mark feedback done"
  on public.feedback
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- The only way to send feedback. SECURITY DEFINER so it can insert although nobody
-- has an insert grant; it checks everything itself.
create or replace function public.submit_feedback(p_kind text, p_message text, p_reply_email text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  message_ text := btrim(coalesce(p_message, ''));
  -- A reply address only for logged-out senders; signed-in senders are linked by account.
  email_ text := case when uid is null then nullif(btrim(coalesce(p_reply_email, '')), '') end;
begin
  if p_kind is null or p_kind not in ('feature', 'problem', 'other') then
    raise exception 'Choose what kind of feedback this is';
  end if;
  if char_length(message_) < 1 then
    raise exception 'Write your feedback';
  end if;
  if char_length(message_) > 2000 then
    raise exception 'Keep your feedback under 2000 characters';
  end if;
  if email_ is not null
     and (char_length(email_) > 254 or email_ !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$') then
    raise exception 'That reply address doesn''t look like an email address';
  end if;

  if uid is not null then
    if (select count(*) from public.feedback f
        where f.user_id = uid and f.created_at > now() - interval '1 hour') >= 5 then
      raise exception 'Too much feedback in the last hour. Please wait a little and try again.';
    end if;
  elsif (select count(*) from public.feedback f
         where f.user_id is null and f.created_at > now() - interval '1 hour') >= 30 then
    raise exception 'Too much feedback in the last hour. Please wait a little and try again.';
  end if;

  insert into public.feedback (kind, message, reply_email, user_id)
  values (p_kind, message_, email_, uid);
end;
$$;

revoke all on function public.submit_feedback(text, text, text) from public;
grant execute on function public.submit_feedback(text, text, text) to anon, authenticated;
