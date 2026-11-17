"use server";

import { updateTag } from "next/cache";
import { getCurrentUser, getMyRole } from "@/lib/auth/user";
import { BANK_TAG } from "@/lib/questions/data";
import { createClient } from "@/lib/supabase/server";

export type RevertResult = { ok: true; version: number } | { ok: false; error: string };

/** Admins restore an earlier version (saved as a new version, so nothing is lost). */
export async function revertQuestion(questionId: string, version: number): Promise<RevertResult> {
  if (!(await getCurrentUser()) || (await getMyRole()) !== "admin") {
    return { ok: false, error: "Only admins can restore old versions." };
  }
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("revert_question", { p_id: questionId, p_version: version });
  if (error || typeof data !== "number") {
    console.error("Could not revert:", error?.message);
    return { ok: false, error: "That version couldn't be restored." };
  }
  updateTag(BANK_TAG);
  return { ok: true, version: data };
}
