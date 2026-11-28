"use server";

import { revalidatePath, updateTag } from "next/cache";
import { QUALITY_TAG } from "@/lib/quality/community";
import { getCurrentUser, getMyRole } from "@/lib/auth/user";
import { createClient } from "@/lib/supabase/server";
import { BANK_TAG, getBank, getFileQuestions } from "@/lib/questions/data";
import { isAutoTag, MAX_TAG_LENGTH, normaliseTag, replaceTag } from "@/lib/questions/tags";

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

/**
 * Admins merge one tag into another (task 20.6). The database records the synonym and
 * saves a new version of every affected question it holds; questions only in the files
 * are sent along, already rewritten, so they get their first database version.
 */
export async function mergeTags(fromText: string, toText: string): Promise<ModerationResult> {
  const me = await getCurrentUser();
  if (!me || (await getMyRole()) !== "admin") return { ok: false, error: "Only admins can do this." };
  const from = normaliseTag(fromText);
  const to = normaliseTag(toText);
  if (!from || !to) return { ok: false, error: "Give both tags, in lower-case words joined by hyphens." };
  if (from === to) return { ok: false, error: "Choose two different tags." };
  if (isAutoTag(from) || isAutoTag(to)) return { ok: false, error: "needs-reference is set automatically." };
  if (from.length > MAX_TAG_LENGTH || to.length > MAX_TAG_LENGTH)
    return { ok: false, error: `Tags can be up to ${MAX_TAG_LENGTH} characters.` };

  const [bank, files] = await Promise.all([getBank(), getFileQuestions()]);
  const inDatabase = new Set([...bank.edited.keys(), ...bank.hidden, ...bank.invalid]);
  const fileQuestions = files
    .filter((q) => !inDatabase.has(q.id) && q.tags.includes(from))
    .map((q) => ({ ...q, tags: replaceTag(q.tags, from, to) }));

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("merge_tag", {
    p_from: from,
    p_to: to,
    p_file_questions: fileQuestions,
  });
  if (error) {
    console.error("Could not merge tags:", error.message);
    if (error.code === "PGRST202") return { ok: false, error: "Merging needs migration 0016 to be run first." };
    return { ok: false, error: /merged into another/.test(error.message) ? error.message : "The tags couldn't be merged." };
  }
  updateTag(BANK_TAG);
  revalidatePath("/moderation");
  const n = typeof data === "number" ? data : 0;
  return { ok: true, message: `Merged ${from} into ${to}: ${n} ${n === 1 ? "question" : "questions"} updated.` };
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
