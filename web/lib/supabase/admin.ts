import { createHmac } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { getSupabaseEnv, isSupabaseConfigured } from "./env";

/**
 * The service role client (task 39.13), for the few things a signed-in person's own
 * session can't do: create an account without an email (already confirmed, so no
 * email is sent), find the account behind a username for signing in, and add an email
 * to an account that has none.
 *
 * SUPABASE_SERVICE_ROLE_KEY bypasses every database rule, so it lives only in the
 * server's environment (on Vercel, never NEXT_PUBLIC_, so it's never sent to a
 * browser) and this file must only be imported by Server Actions, Route Handlers and
 * other server code. Without the key, those features are simply not offered.
 */

export function isAdminConfigured(): boolean {
  return isSupabaseConfigured() && Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

/** Null when the key isn't set. */
export function createAdminClient() {
  if (typeof window !== "undefined") throw new Error("The service role client is for server code only.");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!isSupabaseConfigured() || !key) return null;
  const { url } = getSupabaseEnv();
  return createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

/**
 * A network address, hashed with a secret (the service role key) so the stored value
 * can't be turned back into the address, for the sign-up limit. Null without the key.
 */
export function hashNetworkAddress(address: string): string | null {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return null;
  return createHmac("sha256", key).update(`signup:${address}`).digest("hex");
}
