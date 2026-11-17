"use server";

import { updateTag } from "next/cache";
import { getCurrentUser } from "@/lib/auth/user";
import { loadQuestionValidator } from "@/lib/questions/load";
import { BANK_TAG, getAllQuestions } from "@/lib/questions/data";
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

/** Checks a written question (plain rules + the shared JSON Schema) and puts it straight into the bank. */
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
