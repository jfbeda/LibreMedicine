-- 0037_default_exam.sql
-- The exam the Practise page starts on, saved with the account (task 42.3).
--
--   * profiles.default_exam: an exam code (like UKMLA) or 'any'; null means the UKMLA.
--     People update their own profile already (0001's policy), and suspended accounts
--     may change it too: it affects nobody else (0025 only guards the username).
--   * my_data() (0036) is replaced so "Download my data" includes it.
--
-- Run after 0036.

alter table public.profiles add column default_exam text
  check (default_exam is null or default_exam = 'any' or (default_exam ~ '^[A-Z0-9-]+$' and length(default_exam) <= 40));

comment on column public.profiles.default_exam is
  'The exam the Practise page starts on (Account page setting, 42.3); null = the UKMLA, ''any'' = every exam.';

-- ---------------------------------------------------------------------------
-- my_data() as in 0036, with default_exam in the account section.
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
        'write_prompts', p.write_prompts,
        'default_exam', p.default_exam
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
