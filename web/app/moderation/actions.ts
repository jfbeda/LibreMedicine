"use server";

import { revalidatePath, updateTag } from "next/cache";
import { QUALITY_TAG } from "@/lib/quality/community";
import { getCurrentUser, getMyRole } from "@/lib/auth/user";
import { createClient } from "@/lib/supabase/server";
import { BANK_TAG, getBank, getFileQuestions } from "@/lib/questions/data";
import { isAutoTag, MAX_TAG_LENGTH, normaliseTag, replaceTag } from "@/lib/questions/tags";
import { MAX_DELETE_REASON } from "@/lib/moderation/delete";
import { saveCalls, trySaveCalls } from "@/lib/questions/conflict";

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

const QUESTION_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * Admins delete a question (24.8): a soft delete recorded in deleted_questions, so it
 * disappears everywhere but its answers, ratings and history stay, and it can be undone.
 * Works for questions that only exist as files too.
 */
export async function deleteQuestion(questionId: string, reasonText: string): Promise<ModerationResult> {
  const me = await getCurrentUser();
  if (!me || (await getMyRole()) !== "admin") return { ok: false, error: "Only admins can do this." };
  if (!QUESTION_ID.test(questionId)) return { ok: false, error: "That isn't a valid question id." };
  const reason = reasonText.trim();
  if (reason.length > MAX_DELETE_REASON)
    return { ok: false, error: `Keep the reason under ${MAX_DELETE_REASON + 1} characters.` };

  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_question", { p_id: questionId, p_reason: reason || null });
  if (error) {
    console.error("Could not delete question:", error.message);
    if (error.code === "PGRST202") return { ok: false, error: "Deleting needs migration 0021 to be run first." };
    return { ok: false, error: "The question couldn't be deleted." };
  }
  updateTag(BANK_TAG);
  revalidatePath("/moderation");
  return { ok: true, message: "Question deleted. You can undo this on the Moderation page." };
}

/** Admins undo a deletion (24.8): the question comes back as it was. */
export async function undeleteQuestion(questionId: string): Promise<ModerationResult> {
  const me = await getCurrentUser();
  if (!me || (await getMyRole()) !== "admin") return { ok: false, error: "Only admins can do this." };
  if (!QUESTION_ID.test(questionId)) return { ok: false, error: "That isn't a valid question id." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("undelete_question", { p_id: questionId });
  if (error) {
    console.error("Could not undo the deletion:", error.message);
    return { ok: false, error: "The deletion couldn't be undone. It may already have been undone." };
  }
  updateTag(BANK_TAG);
  revalidatePath("/moderation");
  return { ok: true, message: "Brought back." };
}

/**
 * Admins hide a question, or show it again (39.7), through set_question_hidden (0009).
 * A hidden question leaves practice, lists and its own page, but keeps its history,
 * answers and ratings. A question that only exists as a file has no database row to
 * hide, so it's first copied in as a new version (saved by this admin).
 */
export async function setQuestionHidden(questionId: string, hide: boolean): Promise<ModerationResult> {
  const me = await getCurrentUser();
  if (!me || (await getMyRole()) !== "admin") return { ok: false, error: "Only admins can do this." };
  if (!QUESTION_ID.test(questionId)) return { ok: false, error: "That isn't a valid question id." };

  const supabase = await createClient();
  if (hide) {
    const bank = await getBank();
    if (!bank.versions.has(questionId)) {
      const question = bank.questions.find((q) => q.id === questionId);
      if (!question) return { ok: false, error: "That question couldn't be found." };
      const copied = await trySaveCalls(
        saveCalls({ p_id: questionId, p_content: question, p_summary: "Copied in so it could be hidden", p_source: "file" }),
        (args) => supabase.rpc("save_question", args),
      );
      if (copied.error) {
        console.error("Could not copy the question in before hiding:", copied.error.message);
        return { ok: false, error: "The question couldn't be hidden." };
      }
    }
  }
  const { error } = await supabase.rpc("set_question_hidden", { p_id: questionId, p_hidden: hide });
  if (error) {
    console.error("Could not change whether the question is hidden:", error.message);
    return { ok: false, error: hide ? "The question couldn't be hidden." : "The question couldn't be shown again." };
  }
  updateTag(BANK_TAG);
  revalidatePath("/moderation");
  return { ok: true, message: hide ? "Hidden. You can show it again on the Moderation page." : "Shown again." };
}

/** Admins clear the vandalism flags on a version (39.9): dealt with, or the edit was fine. */
export async function clearEditFlags(questionId: string, version: number): Promise<ModerationResult> {
  const me = await getCurrentUser();
  if (!me || (await getMyRole()) !== "admin") return { ok: false, error: "Only admins can do this." };
  if (!QUESTION_ID.test(questionId) || !Number.isInteger(version)) return { ok: false, error: "That edit wasn't found." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("clear_edit_flags", { p_question_id: questionId, p_version: version });
  if (error) return { ok: false, error: "The flags couldn't be cleared." };
  revalidatePath("/moderation");
  return { ok: true, message: "Flags cleared." };
}

/** Admins stop (or allow again) low ratings from hiding a question. */
export async function setKeepVisible(questionId: string, keep: boolean): Promise<ModerationResult> {
  const me = await getCurrentUser();
  if (!me || (await getMyRole()) !== "admin") return { ok: false, error: "Only admins can do this." };
  if (!QUESTION_ID.test(questionId)) return { ok: false, error: "That isn't a valid question id." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("question_moderation")
    .upsert({ question_id: questionId, keep_visible: keep, updated_by: me.id, updated_at: new Date().toISOString() });
  if (error) return { ok: false, error: "The change couldn't be saved." };
  updateTag(QUALITY_TAG);
  revalidatePath("/moderation");
  return { ok: true, message: keep ? "It will stay visible." : "Ratings can hide it again." };
}
