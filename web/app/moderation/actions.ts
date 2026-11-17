"use server";

import { revalidatePath, updateTag } from "next/cache";
import { QUALITY_TAG } from "@/lib/quality/community";
import { getCurrentUser, getMyRole } from "@/lib/auth/user";
import { createClient } from "@/lib/supabase/server";

export type ModerationResult = { ok: true; message: string } | { ok: false; error: string };

/** Admins close an error report: "resolved" (it was fixed) or "dismissed" (no problem found). */
export async function resolveReport(
  reportId: string,
  input: { outcome: string; note: string },
): Promise<ModerationResult> {
  const me = await getCurrentUser();
  if (!me || (await getMyRole()) !== "admin") return { ok: false, error: "Only admins can do this." };
  if (input.outcome !== "resolved" && input.outcome !== "dismissed") return { ok: false, error: "Choose an outcome." };
  const note = input.note.trim();
  if (note.length < 3) return { ok: false, error: "Add a short note on what you did." };

  const supabase = await createClient();
  const { error, count } = await supabase
    .from("reports")
    .update({ status: input.outcome, resolution_note: note.slice(0, 4000), resolved_by: me.id }, { count: "exact" })
    .eq("id", reportId)
    .eq("status", "open");
  if (error || !count) return { ok: false, error: "The report couldn't be updated. It may already be closed." };
  updateTag(QUALITY_TAG);
  revalidatePath("/moderation");
  return { ok: true, message: input.outcome === "resolved" ? "Marked as fixed." : "Dismissed." };
}

/** Admins stop (or allow again) low ratings from hiding a question. */
export async function setKeepVisible(questionId: string, keep: boolean): Promise<ModerationResult> {
  const me = await getCurrentUser();
  if (!me || (await getMyRole()) !== "admin") return { ok: false, error: "Only admins can do this." };
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(questionId)) return { ok: false, error: "That isn't a valid question id." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("question_moderation")
    .upsert({ question_id: questionId, keep_visible: keep, updated_by: me.id, updated_at: new Date().toISOString() });
  if (error) return { ok: false, error: "The change couldn't be saved." };
  updateTag(QUALITY_TAG);
  revalidatePath("/moderation");
  return { ok: true, message: keep ? "It will stay visible." : "Ratings can hide it again." };
}
