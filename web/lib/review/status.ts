import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { isWithdrawn } from "./rereview";

/**
 * Ids of questions currently out of rotation (open reports from enough different people).
 * Empty if the data isn't available. Cached per request; reads the session, so use inside Suspense.
 */
export const getWithdrawnIds = cache(async (): Promise<Set<string>> => {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("question_open_reports");
    if (error || !data) return new Set();
    return new Set(
      (data as { question_id: string; reporters: number }[])
        .filter((r) => isWithdrawn(r.reporters))
        .map((r) => r.question_id),
    );
  } catch {
    return new Set();
  }
});
