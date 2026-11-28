import { cache } from "react";
import { getCurrentUser } from "@/lib/auth/user";
import { createClient } from "@/lib/supabase/server";

/**
 * The tags the signed-in user follows (task 20.8), oldest first. `available` is false
 * when nobody is signed in or before migration 0018 runs, so Follow buttons stay hidden.
 * Reads the session, so call it inside Suspense. Shared by components on one page.
 */
export const getMyFollows = cache(async (): Promise<{ available: boolean; tags: string[] }> => {
  if (!(await getCurrentUser())) return { available: false, tags: [] };
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.from("tag_follows").select("tag").order("created_at");
    if (error) return { available: false, tags: [] };
    return { available: true, tags: (data ?? []).map((r) => r.tag) };
  } catch {
    return { available: false, tags: [] };
  }
});
