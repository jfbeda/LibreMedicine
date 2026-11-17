"use server";

import { updateTag } from "next/cache";
import { getCurrentUser, getMyDisplayName } from "@/lib/auth/user";
import { loadQuestionValidator } from "@/lib/questions/load";
import { BANK_TAG, getAllQuestions, getFileQuestions, getQuestion } from "@/lib/questions/data";
import { TOPICS } from "@/lib/questions/topics";
import {
  ANONYMOUS,
  buildQuestion,
  generateQuestionId,
  schemaProblems,
  submissionProblems,
  type SubmissionInput,
} from "@/lib/submissions/build";
import { imageProblems } from "@/lib/images/image";
import { createClient } from "@/lib/supabase/server";

export type SubmitResult = { ok: true; questionId: string } | { ok: false; problems: string[] };

/** Checks a written question (plain rules + the shared JSON Schema) and puts it straight into the bank. */
export async function submitQuestion(input: SubmissionInput): Promise<SubmitResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, problems: ["Please log in again to submit a question."] };

  const problems = submissionProblems(
    input,
    TOPICS.map((t) => t.tag),
  );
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

  const existing = new Set((await getAllQuestions()).map((q) => q.id));
  const validate = await loadQuestionValidator();
  const supabase = await createClient();

  // Try a few ids in case of a (very unlikely) clash with the bank or another submission.
  for (let attempt = 0; attempt < 5; attempt++) {
    const id = generateQuestionId(input.topic);
    if (existing.has(id)) continue;
    const question = buildQuestion({ ...input, author }, id);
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
      return { ok: true, questionId: id };
    }
    if (error.code === "23505") continue; // id already taken
    console.error("Could not save question:", error.message);
    const limit = /Too many saves/.test(error.message);
    return {
      ok: false,
      problems: [limit ? error.message : "Your question couldn't be saved right now. Please try again later."],
    };
  }
  return { ok: false, problems: ["Your question couldn't be saved right now. Please try again."] };
}

/** Saves an edit to any question (site or file) as a new version. Anyone signed in can edit. */
export async function editQuestion(questionId: string, input: SubmissionInput, summary: string): Promise<SubmitResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, problems: ["Please log in again to edit this question."] };

  const problems = submissionProblems(
    input,
    TOPICS.map((t) => t.tag),
  );
  problems.push(...imageProblems(input.image, process.env.NEXT_PUBLIC_SUPABASE_URL));
  if (problems.length) return { ok: false, problems };
  const note = summary.trim();
  if (note.length < 3) return { ok: false, problems: ["Say briefly what you changed (for the history)."] };
  if (note.length > 300) return { ok: false, problems: ["Keep the summary under 300 characters."] };

  const files = await getFileQuestions();
  const existing = await getQuestion(questionId);
  if (!existing) return { ok: false, problems: ["That question couldn't be found."] };

  // Keep the original credit: editing doesn't change who wrote the question.
  const question = buildQuestion({ ...input, author: existing.author }, questionId);
  const invalid = schemaProblems(question, await loadQuestionValidator());
  if (invalid.length) return { ok: false, problems: invalid };

  const supabase = await createClient();
  const { error } = await supabase.rpc("save_question", {
    p_id: questionId,
    p_content: question,
    p_summary: note,
    p_source: files.some((q) => q.id === questionId) ? "file" : "site",
  });
  if (error) {
    console.error("Could not save edit:", error.message);
    const limit = /Too many saves/.test(error.message);
    return {
      ok: false,
      problems: [limit ? error.message : "Your changes couldn't be saved right now. Please try again later."],
    };
  }
  updateTag(BANK_TAG);
  return { ok: true, questionId };
}
