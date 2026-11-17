"use server";

import { getCurrentUser } from "@/lib/auth/user";
import { loadQuestionValidator } from "@/lib/questions/load";
import { getAllQuestions } from "@/lib/questions/data";
import { TOPICS } from "@/lib/questions/topics";
import {
  buildQuestion,
  generateQuestionId,
  schemaProblems,
  submissionProblems,
  type SubmissionInput,
} from "@/lib/submissions/build";
import { createClient } from "@/lib/supabase/server";

export type SubmitResult = { ok: true; questionId: string } | { ok: false; problems: string[] };

/** Checks a written question (plain rules + the shared JSON Schema) and saves it for review. */
export async function submitQuestion(input: SubmissionInput): Promise<SubmitResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, problems: ["Please log in again to submit a question."] };

  const problems = submissionProblems(
    input,
    TOPICS.map((t) => t.tag),
  );
  if (problems.length) return { ok: false, problems };

  const existing = new Set((await getAllQuestions()).map((q) => q.id));
  const validate = await loadQuestionValidator();
  const supabase = await createClient();

  // Try a few ids in case of a (very unlikely) clash with the bank or another submission.
  for (let attempt = 0; attempt < 5; attempt++) {
    const id = generateQuestionId(input.topic);
    if (existing.has(id)) continue;
    const question = buildQuestion(input, id);
    const invalid = schemaProblems(question, validate);
    if (invalid.length) return { ok: false, problems: invalid };

    const { error } = await supabase.from("submissions").insert({ question_id: id, content: question });
    if (!error) return { ok: true, questionId: id };
    if (error.code === "23505") continue; // id already used by another submission
    console.error("Could not save submission:", error.message);
    return { ok: false, problems: ["Your question couldn't be saved right now. Please try again later."] };
  }
  return { ok: false, problems: ["Your question couldn't be saved right now. Please try again."] };
}

/** Saves an author's edits to their own submission. The database sends it back to "pending". */
export async function updateQuestion(submissionId: string, input: SubmissionInput): Promise<SubmitResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, problems: ["Please log in again to edit your question."] };

  const problems = submissionProblems(
    input,
    TOPICS.map((t) => t.tag),
  );
  if (problems.length) return { ok: false, problems };

  const supabase = await createClient();
  const { data: existing, error: readError } = await supabase
    .from("submissions")
    .select("question_id, status, author_id")
    .eq("id", submissionId)
    .eq("author_id", user.id)
    .single();
  if (readError || !existing) return { ok: false, problems: ["That question couldn't be found."] };
  if (existing.status !== "pending" && existing.status !== "changes_requested") {
    return { ok: false, problems: ["This question has already been reviewed and can no longer be edited."] };
  }

  const question = buildQuestion(input, existing.question_id as string);
  const invalid = schemaProblems(question, await loadQuestionValidator());
  if (invalid.length) return { ok: false, problems: invalid };

  const { error } = await supabase.from("submissions").update({ content: question }).eq("id", submissionId);
  if (error) {
    console.error("Could not update submission:", error.message);
    return { ok: false, problems: ["Your changes couldn't be saved right now. Please try again later."] };
  }
  return { ok: true, questionId: existing.question_id as string };
}
