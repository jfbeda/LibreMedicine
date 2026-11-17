import { cache } from "react";
import { getCurrentUser } from "@/lib/auth/user";
import { createClient } from "@/lib/supabase/server";
import type { Attempt } from "./summary";

export type MyAttempts = { ok: true; attempts: Attempt[] } | { ok: false; reason: "logged-out" | "unavailable" };

/**
 * The signed-in user's attempts (RLS returns only their own rows).
 * Wrapped in React cache() so several components on one page share one query.
 * Reads the session, so use it inside a Suspense boundary.
 */
export const getMyAttempts = cache(async (): Promise<MyAttempts> => {
  const user = await getCurrentUser();
  if (!user) return { ok: false, reason: "logged-out" };
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("attempts")
      .select("question_id, chosen, correct, created_at")
      .order("created_at", { ascending: false })
      .limit(5000);
    if (error) {
      console.error("Could not load attempts:", error.message);
      return { ok: false, reason: "unavailable" };
    }
    return { ok: true, attempts: (data ?? []) as Attempt[] };
  } catch (error) {
    console.error("Could not load attempts:", error);
    return { ok: false, reason: "unavailable" };
  }
});
