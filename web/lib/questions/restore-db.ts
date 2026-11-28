import type { createClient } from "@/lib/supabase/server";

/**
 * True once migration 0015 lets anyone signed in restore (task 21.5). Before it
 * runs, restore_available() doesn't exist, so this is false and the Restore button
 * stays admin-only.
 */
export async function restoreForAll(supabase: Awaited<ReturnType<typeof createClient>>): Promise<boolean> {
  const { data, error } = await supabase.rpc("restore_available");
  return !error && data === true;
}
