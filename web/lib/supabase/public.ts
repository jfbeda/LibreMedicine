import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { getSupabaseEnv, isSupabaseConfigured } from "./env";

/**
 * A Supabase client with no user session, for reading public data (the question
 * bank) inside cached functions, where cookies can't be used. Returns null when
 * Supabase isn't configured (for example in CI builds).
 */
export function createPublicClient() {
  if (!isSupabaseConfigured()) return null;
  const { url, anonKey } = getSupabaseEnv();
  return createClient<Database>(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
}
