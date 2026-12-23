-- 0036_question_drafts.sql
-- Saving a question as a draft to finish later (task 41.7).
--
--   * A draft is the editor's form as it was (the same shape the site sends when
--     submitting), kept for its writer only. It isn't in the bank, has no question id,
--     and nobody else can read it, admins included through the site.
--   * Read and written directly through the data API, guarded by row level security:
--     each person sees, changes and deletes only their own drafts.
--   * Up to 50 drafts per person and about 200 KB each, so the table can't be used as
--     free storage.
--   * Deleted with the account (foreign key, on delete cascade), and when the draft is
--     submitted (the site deletes it once the question is in the bank).
--   * my_data() (0033) is replaced so "Download my data" includes drafts.
--
-- Run after 0035.

create table public.question_drafts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  content     jsonb not null check (jsonb_typeof(content) = 'object' and pg_column_size(content) <= 200000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.question_drafts is
  'Unfinished questions, private to their writer (41.7). Submitted drafts are deleted.';

create index question_drafts_user on public.question_drafts (user_id, updated_at desc);

alter table public.question_drafts enable row level security;
revoke all on public.question_drafts from anon, authenticated;
grant select, insert, update, delete on public.question_drafts to authenticated;

create policy "Own drafts: read" on public.question_drafts
  for select to authenticated using (user_id = auth.uid());
create policy "Own drafts: add" on public.question_drafts
  for insert to authenticated with check (user_id = auth.uid());
create policy "Own drafts: change" on public.question_drafts
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Own drafts: delete" on public.question_drafts
  for delete to authenticated using (user_id = auth.uid());

-- The limit, the owner and the dates are kept by the database, not trusted from the browser.
create or replace function public.question_drafts_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if (select count(*) from public.question_drafts where user_id = new.user_id) >= 50 then
      raise exception 'You can keep up to 50 drafts. Finish or delete one first.';
    end if;
    new.created_at := now();
  else
    new.user_id := old.user_id;
    new.created_at := old.created_at;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.question_drafts_guard() from public, anon, authenticated;

create trigger question_drafts_guard before insert or update on public.question_drafts
  for each row execute function public.question_drafts_guard();

-- ---------------------------------------------------------------------------
-- my_data() as in 0033, with a 'question_drafts' section.
-- ---------------------------------------------------------------------------

create or replace function public.my_data()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Please log in again.';
  end if;

  return jsonb_build_object(
    'account', (
      select jsonb_build_object(
        'id', u.id,
        'email', u.email,
        'signed_up_at', u.created_at,
        'last_signed_in_at', u.last_sign_in_at,
        'username', p.display_name,
        'role', p.role,
        'suspended_at', p.suspended_at,
        'write_prompts', p.write_prompts
      )
      from auth.users u
      left join public.profiles p on p.id = u.id
      where u.id = uid
    ),
    'answers', coalesce((
      select jsonb_agg(jsonb_build_object(
        'question_id', a.question_id, 'chosen', a.chosen, 'correct', a.correct, 'at', a.created_at
      ) order by a.created_at)
      from public.attempts a where a.user_id = uid
    ), '[]'::jsonb),
    'ratings', coalesce((
      select jsonb_agg(jsonb_build_object(
        'question_id', r.question_id, 'stars', r.stars, 'unclear', r.unclear,
        'unhelpful_explanation', r.unhelpful_explanation,
        'created_at', r.created_at, 'updated_at', r.updated_at
      ) order by r.created_at)
      from public.ratings r where r.user_id = uid
    ), '[]'::jsonb),
    'difficulty_votes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'question_id', d.question_id, 'level', d.level, 'at', d.created_at
      ) order by d.created_at)
      from public.difficulty_votes d where d.user_id = uid
    ), '[]'::jsonb),
    'comments', coalesce((
      select jsonb_agg(jsonb_build_object(
        'question_id', c.question_id, 'comment', c.body, 'at', c.created_at
      ) order by c.created_at)
      from public.question_comments c where c.user_id = uid
    ), '[]'::jsonb),
    'error_reports', coalesce((
      select jsonb_agg(jsonb_build_object(
        'question_id', r.question_id, 'reason', r.reason, 'details', r.details, 'source', r.source,
        'status', r.status, 'resolution_note', r.resolution_note,
        'created_at', r.created_at, 'updated_at', r.updated_at
      ) order by r.created_at)
      from public.reports r where r.reporter_id = uid
    ), '[]'::jsonb),
    'vandalism_flags', coalesce((
      select jsonb_agg(jsonb_build_object(
        'question_id', f.question_id, 'version', f.version, 'at', f.created_at
      ) order by f.created_at)
      from public.edit_flags f where f.user_id = uid
    ), '[]'::jsonb),
    'feedback', coalesce((
      select jsonb_agg(jsonb_build_object(
        'kind', f.kind, 'message', f.message, 'reply_email', f.reply_email, 'done', f.done, 'at', f.created_at
      ) order by f.created_at)
      from public.feedback f where f.user_id = uid
    ), '[]'::jsonb),
    'questions_written', coalesce((
      select jsonb_agg(jsonb_build_object(
        'question_id', q.id, 'created_at', q.created_at, 'hidden', q.hidden, 'current_content', q.content
      ) order by q.created_at)
      from public.bank_questions q where q.created_by = uid
    ), '[]'::jsonb),
    'question_edits', coalesce((
      select jsonb_agg(jsonb_build_object(
        'question_id', v.question_id, 'version', v.version, 'summary', v.summary,
        'at', v.created_at, 'content', v.content
      ) order by v.created_at)
      from public.question_versions v where v.editor_id = uid
    ), '[]'::jsonb),
    'tag_description_edits', coalesce((
      select jsonb_agg(jsonb_build_object(
        'tag', t.tag, 'version', t.version, 'description', t.description, 'at', t.created_at
      ) order by t.created_at)
      from public.tag_description_versions t where t.editor_id = uid
    ), '[]'::jsonb),
    'submissions_before_the_open_bank', coalesce((
      select jsonb_agg(jsonb_build_object(
        'question_id', s.question_id, 'status', s.status, 'reviewer_comment', s.reviewer_comment,
        'content', s.content, 'created_at', s.created_at, 'updated_at', s.updated_at
      ) order by s.created_at)
      from public.submissions s where s.author_id = uid
    ), '[]'::jsonb),
    'question_drafts', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', d.id, 'content', d.content, 'created_at', d.created_at, 'updated_at', d.updated_at
      ) order by d.created_at)
      from public.question_drafts d where d.user_id = uid
    ), '[]'::jsonb),
    'uploaded_images', coalesce((
      select jsonb_agg(jsonb_build_object('path', o.name, 'uploaded_at', o.created_at) order by o.created_at)
      from storage.objects o
      where o.bucket_id = 'question-images'
        and (storage.foldername(o.name))[1] = uid::text
    ), '[]'::jsonb)
  );
end;
$$;

comment on function public.my_data() is
  'Everything stored about the signed-in user, as JSON, for "Download my data".';

revoke all on function public.my_data() from public, anon;
grant execute on function public.my_data() to authenticated;
