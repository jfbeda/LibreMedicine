"use server";

import { updateTag } from "next/cache";
import { isSuspendedError, SUSPENDED_MESSAGE } from "@/lib/auth/suspension";
import { getCurrentUser, getMyRole } from "@/lib/auth/user";
import { deleteUnusedImage } from "@/lib/images/storage";
import { loadQuestionValidator } from "@/lib/questions/load";
import { BANK_TAG, getBaseVersion, getFileQuestions, getQuestion } from "@/lib/questions/data";
import { isEditConflict, restoreCalls, saveCalls, trySaveCalls } from "@/lib/questions/conflict";
import { parseRenames, restoreRenames } from "@/lib/questions/distribution";
import { canRestore, restoreSummaryProblems } from "@/lib/questions/restore";
import { restoreForAll } from "@/lib/questions/restore-db";
import type { Question } from "@/lib/questions/types";
import { schemaProblems } from "@/lib/submissions/build";
import { createClient } from "@/lib/supabase/server";

export type RevertResult = { ok: true; version: number } | { ok: false; error: string };

/** True if the image file can still be loaded (a replaced or removed image's file is deleted, 21.3). */
async function imageStillStored(url: string): Promise<boolean> {
  try {
    return (await fetch(url, { method: "HEAD", cache: "no-store" })).ok;
  } catch {
    return true; // can't tell (offline): keep the image rather than drop it by mistake
  }
}

/**
 * Restores an earlier version, saved as a new version credited to the person
 * restoring, so nothing is lost (21.5: anyone signed in, once 0015 has run; admins
 * before that). If that version's image file has since been deleted, it's restored
 * without the image, so the live question never shows a broken picture. If the
 * restore swaps the image, the one being replaced is deleted, as with an edit.
 */
export async function revertQuestion(
  questionId: string,
  version: number,
  summary = "",
  /** The newest version shown when the history was opened (22.1): refused if someone saved since. */
  baseVersion?: number,
): Promise<RevertResult> {
  const signedIn = Boolean(await getCurrentUser());
  if (!signedIn) return { ok: false, error: "Please log in again to restore a version." };
  const supabase = await createClient();
  const forAll = await restoreForAll(supabase);
  if (!canRestore({ signedIn, admin: (await getMyRole()) === "admin" }, forAll)) {
    return { ok: false, error: "Only admins can restore old versions for now." };
  }
  const problems = restoreSummaryProblems(summary);
  if (problems.length) return { ok: false, error: problems[0] };
  const note = summary.trim() || `Restored version ${version}`;
  const current = await getQuestion(questionId);
  const { data: history } = await supabase.rpc("question_history", { p_id: questionId });
  const restored = history?.find((v) => v.version === version)?.content as unknown as Question | undefined;

  let newVersion: number | null = null;
  let errorText = "";
  let suspended = false;
  let conflict = false;
  const base = Number.isInteger(baseVersion) ? baseVersion : undefined;
  if (restored?.image && restored.image.url !== current?.image?.url && !(await imageStillStored(restored.image.url))) {
    const withoutImage = { ...restored };
    delete withoutImage.image;
    const save = {
      p_id: questionId,
      p_content: withoutImage,
      p_summary: `${note} (without its image, whose file had been deleted)`.slice(0, 300),
      p_source: (await getFileQuestions()).some((q) => q.id === questionId) ? ("file" as const) : ("site" as const),
    };
    const { data, error } = await trySaveCalls(saveCalls(save, { baseVersion: base }), (args) =>
      supabase.rpc("save_question", args),
    );
    if (!error && typeof data === "number") newVersion = data;
    else {
      console.error("Could not restore without the image:", error?.message);
      conflict = isEditConflict(error);
      suspended = isSuspendedError(error);
      errorText = error?.message ?? "";
    }
  } else {
    // Answers given since a minor edit follow the options back to the restored wording (22.2).
    let renames: { from: string; to: string }[] = [];
    const live = history?.[0]?.content as unknown as Question | undefined;
    if (forAll && restored && live) {
      const { data: edits } = await supabase.rpc("question_option_renames", { p_question_id: questionId });
      renames = restoreRenames(
        { version, options: Object.values(restored.options) },
        Object.values(live.options),
        (edits ?? []).map((e) => ({ version: e.version, renames: parseRenames(e.renames) })),
      );
    }
    const { data, error } = await trySaveCalls(
      restoreCalls({ p_id: questionId, p_version: version, p_summary: note }, { forAll, baseVersion: base, renames }),
      (args) => supabase.rpc("revert_question", args),
    );
    if (!error && typeof data === "number") newVersion = data;
    else {
      console.error("Could not revert:", error?.message);
      conflict = isEditConflict(error);
      suspended = isSuspendedError(error);
      errorText = error?.message ?? "";
    }
  }
  if (conflict) {
    updateTag(BANK_TAG);
    return {
      ok: false,
      error: "Someone else saved this question after you opened the history, so nothing has been restored. Reload the page to see their change.",
    };
  }
  if (newVersion === null) {
    return {
      ok: false,
      error: suspended
        ? SUSPENDED_MESSAGE
        : /Too many saves/.test(errorText)
          ? errorText
          : "That version couldn't be restored.",
    };
  }

  updateTag(BANK_TAG);
  if (current?.image && current.image.url !== restored?.image?.url) await deleteUnusedImage(supabase, current.image.url);
  return { ok: true, version: newVersion };
}

export type RemoveImageResult = { ok: true } | { ok: false; error: string };

/**
 * Admins remove a question's image (task 21.3): saves a new version without the
 * image, then deletes the file so it's no longer public.
 */
export async function removeQuestionImage(questionId: string): Promise<RemoveImageResult> {
  if (!(await getCurrentUser()) || (await getMyRole()) !== "admin") {
    return { ok: false, error: "Only admins can remove an image this way. Anyone can remove it by editing." };
  }
  const question = await getQuestion(questionId);
  if (!question?.image) return { ok: false, error: "This question has no image." };

  const withoutImage = { ...question };
  delete withoutImage.image;
  const invalid = schemaProblems(withoutImage, await loadQuestionValidator());
  if (invalid.length) return { ok: false, error: "The question couldn't be saved without its image." };

  const supabase = await createClient();
  const save = {
    p_id: questionId,
    p_content: withoutImage,
    p_summary: "Removed the image (admin)",
    p_source: (await getFileQuestions()).some((q) => q.id === questionId) ? ("file" as const) : ("site" as const),
  };
  // Saved over the version just read, so a newer edit is never replaced by this older content (22.1).
  const { error } = await trySaveCalls(saveCalls(save, { baseVersion: await getBaseVersion(questionId) }), (args) =>
    supabase.rpc("save_question", args),
  );
  if (isEditConflict(error)) {
    updateTag(BANK_TAG);
    return { ok: false, error: "Someone else saved this question just now. Reload the page and try again." };
  }
  if (error) {
    console.error("Could not remove image:", error.message);
    return { ok: false, error: /Too many saves/.test(error.message) ? error.message : "The image couldn't be removed." };
  }
  updateTag(BANK_TAG);
  await deleteUnusedImage(supabase, question.image.url);
  return { ok: true };
}

export type FlagResult = { ok: true } | { ok: false; error: string };

const FLAG_MESSAGES = [
  "Please log in again.",
  "That version doesn't exist.",
  "You've flagged a lot of edits in the last hour. Please wait a little and try again.",
];

/** Flags a version as vandalism (39.9), so admins see it on the Moderation page. */
export async function flagEdit(questionId: string, version: number): Promise<FlagResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in again." };
  if (!Number.isInteger(version) || version < 1) return { ok: false, error: "That version doesn't exist." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("flag_edit", { p_question_id: questionId, p_version: version });
  if (error) {
    console.error("Could not flag the edit:", error.message);
    if (isSuspendedError(error)) return { ok: false, error: SUSPENDED_MESSAGE };
    if (error.code === "PGRST202") return { ok: false, error: "Flagging needs migration 0031 to be run first." };
    return { ok: false, error: FLAG_MESSAGES.includes(error.message) ? error.message : "The edit couldn't be flagged." };
  }
  return { ok: true };
}

