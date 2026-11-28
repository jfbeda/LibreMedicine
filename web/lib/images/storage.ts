import type { SupabaseClient } from "@supabase/supabase-js";
import { IMAGE_BUCKET, imageObjectPath } from "./image";

/**
 * Deletes an image file that no question uses any more (task 21.3), so replaced or
 * removed images don't stay public. Call it only after the save that stopped using
 * the image has succeeded. Storage rules decide who may delete (migration 0014): the
 * uploader, anyone once no current question uses a file that was once saved in a
 * question, and admins. Failures are logged, never shown: the save itself worked.
 */
export async function deleteUnusedImage(supabase: SupabaseClient, url: string | undefined): Promise<void> {
  const path = url ? imageObjectPath(url) : null;
  if (!path) return;
  const { data, error } = await supabase.storage.from(IMAGE_BUCKET).remove([path]);
  if (error) console.error("Could not delete unused image:", error.message);
  // Storage answers with an empty list when its rules refused (for example before migration 0014).
  else if (!data || data.length === 0) console.warn("Unused image was not deleted (not allowed yet?):", path);
}
