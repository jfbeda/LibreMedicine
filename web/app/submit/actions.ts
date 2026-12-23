"use server";

import { sortOptions } from "@/lib/questions/order";
import { updateTag } from "next/cache";
import { suspendedOr } from "@/lib/auth/suspension";
import { getCurrentUser, getMyDisplayName } from "@/lib/auth/user";
import { loadQuestionValidator } from "@/lib/questions/load";
import { BANK_TAG, getBank, getFileQuestions, getQuestion, getTagSynonyms } from "@/lib/questions/data";
import { EDIT_CONFLICT_MESSAGE, isEditConflict, saveCalls, trySaveCalls } from "@/lib/questions/conflict";
import { cleanTags } from "@/lib/questions/tags";
import {
  ANONYMOUS,
  buildQuestion,
  generateQuestionId,
  schemaProblems,
  submissionProblems,
  type SubmissionInput,
} from "@/lib/submissions/build";
import { minorEditProblems, optionRenames } from "@/lib/submissions/minor";
import { imageProblems } from "@/lib/images/image";
import { isLegacyImage } from "@/lib/images/credit";
import { deleteUnusedImage } from "@/lib/images/storage";
import { createClient } from "@/lib/supabase/server";
import { parseDraftId } from "@/lib/submissions/drafts";

export type SubmitResult =
  | { ok: true; questionId: string }
  | { ok: false; problems: string[]; /** Someone else saved first (22.1). */ conflict?: boolean };

/**
 * Checks a written question (plain rules + the shared JSON Schema) and puts it straight into the bank.
 * When it was written from a draft (41.7), the draft is deleted once the question is saved.
 */
export async function submitQuestion(sent: SubmissionInput, draftId: string | null = null): Promise<SubmitResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, problems: ["Please log in again to submit a question."] };
  // Merged tags are saved as their main tag (20.6).
  const input = { ...sent, tags: cleanTags(sent.tags, await getTagSynonyms()) };

  const problems = submissionProblems(input);
  problems.push(...imageProblems(input.image, process.env.NEXT_PUBLIC_SUPABASE_URL));
  if (problems.length) return { ok: false, problems };

  // The credited name is decided here, never taken from the browser.
  let author = ANONYMOUS;
  if (input.credit === "username") {
    const name = await getMyDisplayName();
    if (!name)
      return { ok: false, problems: ["Set a username on your Account page first, or choose to post anonymously."] };
    author = name;
  }

  // Every id in use, including hidden and deleted questions (24.8): a new question must
  // never take a deleted one's id, or it would be deleted too.
  const bank = await getBank();
  const existing = new Set([...bank.questions.map((q) => q.id), ...bank.versions.keys(), ...bank.deletedIds]);
  const validate = await loadQuestionValidator();
  const supabase = await createClient();

  // Try a few ids in case of a (very unlikely) clash with the bank or another submission.
  for (let attempt = 0; attempt < 5; attempt++) {
    const id = generateQuestionId(cleanTags(input.tags)[0]);
    if (existing.has(id)) continue;
    // An own-work image is credited like the question (username or "Anonymous").
    const question = buildQuestion({ ...input, author, imageAuthor: author }, id);
    const invalid = schemaProblems(question, validate);
    if (invalid.length) return { ok: false, problems: invalid };

    const { error } = await supabase.rpc("save_question", {
      p_id: id,
      p_content: question,
      p_summary: "Written on the site",
      p_source: "site",
    });
    if (!error) {
      updateTag(BANK_TAG);
      const draft = parseDraftId(draftId);
      if (draft) {
        // Best effort: the question is saved either way, and a leftover draft can be deleted by hand.
        const { error: draftError } = await supabase.from("question_drafts").delete().eq("id", draft);
        if (draftError) console.error("Could not delete the submitted draft:", draftError.message);
      }
      return { ok: true, questionId: id };
    }
    if (error.code === "23505") continue; // id already taken
    console.error("Could not save question:", error.message);
    const limit = /Too many saves/.test(error.message);
    return {
      ok: false,
      problems: [limit ? error.message : suspendedOr(error, "Your question couldn't be saved right now. Please try again later.")],
    };
  }
  return { ok: false, problems: ["Your question couldn't be saved right now. Please try again."] };
}

/**
 * Saves an edit to any question (site or file) as a new version. Anyone signed in can edit.
 * A minor edit (typos, wording) needs no summary and keeps the answer counts (task 19.1).
 * If someone else has saved since the edit page was opened, nothing is saved (22.1).
 */
export async function editQuestion(
  questionId: string,
  sent: SubmissionInput,
  summary: string,
  minor = false,
  /** The version the edit page was opened at (22.1); a newer save makes this one refused. */
  baseVersion?: number,
): Promise<SubmitResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, problems: ["Please log in again to edit this question."] };
  // Merged tags are saved as their main tag (20.6).
  const input = { ...sent, tags: cleanTags(sent.tags, await getTagSynonyms()) };

  const problems = submissionProblems(input);
  problems.push(...imageProblems(input.image, process.env.NEXT_PUBLIC_SUPABASE_URL));
  if (problems.length) return { ok: false, problems };
  const note = summary.trim();
  if (!minor && note.length < 3) return { ok: false, problems: ["Say briefly what you changed (for the history)."] };
  if (note.length > 300) return { ok: false, problems: ["Keep the summary under 300 characters."] };

  const files = await getFileQuestions();
  const stored = await getQuestion(questionId);
  if (!stored) return { ok: false, problems: ["That question couldn't be found."] };
  // The editor's boxes follow the sorted options (questionToInput, 39.5), so compare with those.
  const existing = sortOptions(stored).question;

  // Options are matched by form box, which questionToInput fills with the saved letters.
  if (minor) {
    const minorProblems = minorEditProblems(existing, input);
    if (minorProblems.length) return { ok: false, problems: minorProblems };
  }

  // Keep the original credit: editing doesn't change who wrote the question. An own-work
  // image keeps its credit if it's the same image; a new one is credited to this editor.
  const sameImage = existing.image && input.image && existing.image.url === input.image.url;
  const imageAuthor =
    sameImage && existing.image && !isLegacyImage(existing.image) && existing.image.source === "own-work"
      ? existing.image.author
      : ((await getMyDisplayName()) ?? ANONYMOUS);
  const question = buildQuestion({ ...input, author: existing.author, imageAuthor }, questionId);
  const invalid = schemaProblems(question, await loadQuestionValidator());
  if (invalid.length) return { ok: false, problems: invalid };

  const supabase = await createClient();
  const save = {
    p_id: questionId,
    p_content: question,
    p_summary: note,
    p_source: files.some((q) => q.id === questionId) ? ("file" as const) : ("site" as const),
  };
  // Tries the call with the base version first (0019), then without it, then (for a
  // minor edit) as a normal edit, so saving works before those migrations run.
  const calls = saveCalls(save, {
    baseVersion: Number.isInteger(baseVersion) ? baseVersion : undefined,
    minor,
    renames: minor ? optionRenames(existing, input) : undefined,
  });
  const { error } = await trySaveCalls(calls, (args) => supabase.rpc("save_question", args));
  if (isEditConflict(error)) {
    // Refresh the cached bank so "Load the latest version" really shows the newer save.
    updateTag(BANK_TAG);
    return { ok: false, conflict: true, problems: [EDIT_CONFLICT_MESSAGE] };
  }
  if (error) {
    console.error("Could not save edit:", error.message);
    // Messages written for people (the rate limit, the database's minor-edit rules) are shown as they are.
    const readable = /Too many saves|minor edit can't/i.test(error.message);
    return {
      ok: false,
      problems: [readable ? error.message : suspendedOr(error, "Your changes couldn't be saved right now. Please try again later.")],
    };
  }
  updateTag(BANK_TAG);
  // The old image is no longer used once the edit is saved: delete its file (not before,
  // so an abandoned edit never takes the image away from the live question).
  if (existing.image && existing.image.url !== question.image?.url) {
    await deleteUnusedImage(supabase, existing.image.url);
  }
  return { ok: true, questionId };
}
