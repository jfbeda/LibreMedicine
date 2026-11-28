-- 0014_image_cleanup.sql
-- Old image files must not stay public (task 21.3).
--
-- When an image is replaced or removed, the app deletes the old file once the
-- save has succeeded. Until now, people could delete only files in their own
-- folder (0011), so an editor replacing someone else's image couldn't. This adds:
--
--   * question_image_deletable(name): true when a file was used by a saved question
--     version but no current question uses it any more. Files that were never saved
--     in a question (someone's upload still in progress) are NOT deletable this way,
--     so nobody can delete another person's upload before they save it.
--   * a storage rule letting any signed-in user delete such a file;
--   * a storage rule letting admins delete any question image (for "Remove image").
--
-- Files are removed through the Storage API (supabase.storage.remove), which
-- applies these rules. No service-role key is used by the app.
--
-- NOTE: not yet run against the owner's database (see BLOCKERS.md).

create or replace function public.question_image_deletable(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  -- A file's public address ends in "/question-images/<name>" (17 + length(name) characters).
  select exists (
           select 1 from public.question_versions v
           where right(v.content->'image'->>'url', length(p_name) + 17) = '/question-images/' || p_name
         )
     and not exists (
           select 1 from public.bank_questions q
           where right(q.content->'image'->>'url', length(p_name) + 17) = '/question-images/' || p_name
         );
$$;

comment on function public.question_image_deletable(text) is
  'True when an image file was saved in a question version but no current question uses it (task 21.3).';

revoke all on function public.question_image_deletable(text) from public, anon;
grant execute on function public.question_image_deletable(text) to authenticated;

-- Anyone signed in can delete an image no current question uses any more.
create policy "Users delete question images no question uses"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'question-images'
    and public.question_image_deletable(name)
  );

-- Admins can delete any question image (the "Remove image" action).
create policy "Admins delete any question image"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'question-images'
    and public.is_admin()
  );
