-- 0011_question_images.sql
-- One image per question (task 16.8), stored in Supabase Storage.
--   * Bucket "question-images": public (questions are public), at most 1 MB per
--     file, JPEG / PNG / WebP only. Storage enforces these limits on upload.
--   * Signed-in users may upload only into a folder named after their own user id,
--     and may delete only their own files. Nobody else can write.
--
-- NOTE: not yet run against the owner's database (see BLOCKERS.md).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('question-images', 'question-images', true, 1048576, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Signed-in users can upload question images, only into their own folder ("<user id>/...").
create policy "Users upload question images to their own folder"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'question-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Signed-in users can delete their own question images.
create policy "Users delete their own question images"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'question-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Reading needs no policy: the bucket is public, so images load from their public URL.
