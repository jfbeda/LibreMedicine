import { createClient } from "@/lib/supabase/server";

/**
 * How much feedback isn't done yet (26.12), for the admin header link. One count-only
 * query; the database returns nothing to non-admins (row level security), so call it
 * only for admins. Null if it can't be read (for example before migration 0023 runs).
 */
export async function getFeedbackNotDone(): Promise<number | null> {
  try {
    const supabase = await createClient();
    const { count, error } = await supabase
      .from("feedback")
      .select("id", { count: "exact", head: true })
      .eq("done", false);
    return error ? null : (count ?? null);
  } catch {
    return null;
  }
}
