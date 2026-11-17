import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export { START_PATH } from "./routes";

/**
 * The signed-in user's id and email, or null if logged out (or Supabase isn't configured).
 * Reads the session cookie, so call it from inside a Suspense boundary.
 */
export async function getCurrentUser(): Promise<{ id: string; email: string | null } | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    return data.user ? { id: data.user.id, email: data.user.email ?? null } : null;
  } catch {
    return null;
  }
}
