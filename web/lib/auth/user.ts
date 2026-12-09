import type { Role } from "@/lib/trust/rules";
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

export type { Role };

/** The signed-in user's role from their profile, or null if logged out or unavailable. */
export async function getMyRole(): Promise<Role | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    return (data?.role as Role | undefined) ?? null;
  } catch {
    return null;
  }
}

/** The signed-in user's username (profiles.display_name), or null if not set. */
export async function getMyDisplayName(): Promise<string | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle();
    const name = data?.display_name?.trim();
    return name ? name : null;
  } catch {
    return null;
  }
}

/**
 * Whether the signed-in user's account is suspended (task 32.4). False when signed
 * out, or before migration 0025 has run (the function doesn't exist yet).
 */
export async function getAmISuspended(): Promise<boolean> {
  const user = await getCurrentUser();
  if (!user) return false;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("is_suspended");
    return !error && data === true;
  } catch {
    return false;
  }
}
