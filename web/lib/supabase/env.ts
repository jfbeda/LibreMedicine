/** True when both public Supabase settings are present. */
export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

/**
 * Reads the public Supabase settings from the environment.
 * Values come from web/.env.local (see web/.env.example and docs/SETUP-supabase.md).
 * Only the public URL and anon key are used here. The service role key is read only by
 * lib/supabase/admin.ts, on the server, and must never be given a NEXT_PUBLIC_ name.
 */
export function getSupabaseEnv(): { url: string; anonKey: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "Supabase is not configured. Copy web/.env.example to web/.env.local and fill in " +
        "NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (see docs/SETUP-supabase.md).",
    );
  }

  return { url, anonKey };
}
