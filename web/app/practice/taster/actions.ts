"use server";

import { getCurrentUser } from "@/lib/auth/user";
import { checkAnswer } from "@/lib/questions/answer";
import { getListedQuestions } from "@/lib/questions/data";
import { createClient } from "@/lib/supabase/server";
import { parseTasterAnswers } from "@/lib/try/session";

export type SaveTasterResult = { ok: true; saved: number; skipped: number } | { ok: false; error: string };

/**
 * Saves the 10-question taster's answers to the signed-in person's progress (48.1), once
 * they press the button on /practice/taster. Each answer is marked here on the server from
 * the letter chosen, as any answer is, and saved as an ordinary attempt, so Practise's
 * "Ones I haven't answered" skips these questions. A question this person has already
 * answered is left alone, so pressing twice (or coming back) adds nothing.
 */
export async function saveTasterAnswers(q: string, a: string): Promise<SaveTasterResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please sign in again to save these answers." };

  const { questions } = await getListedQuestions();
  const byId = new Map(questions.map((question) => [question.id, question]));
  const answers = parseTasterAnswers({ q, a }, new Set(byId.keys()));
  if (answers.length === 0) return { ok: false, error: "There are no taster answers here to save." };

  const supabase = await createClient();
  // Only this person's own attempts are readable (row level security, 0002).
  const { data: existing, error: readError } = await supabase
    .from("attempts")
    .select("question_id")
    .in(
      "question_id",
      answers.map((answer) => answer.id),
    );
  if (readError) {
    console.error("Could not read attempts for the taster:", readError.message);
    return { ok: false, error: "Your answers couldn't be saved just now. Please try again." };
  }
  const done = new Set((existing ?? []).map((row) => row.question_id));

  const rows = answers.flatMap(({ id, chosen }) => {
    const question = byId.get(id);
    const reveal = question && !done.has(id) ? checkAnswer(question, chosen) : null;
    if (!question || !reveal) return [];
    return [{ question_id: id, chosen: reveal.chosen, correct: reveal.correct, chosen_text: question.options[reveal.chosen] ?? null }];
  });

  if (rows.length > 0) {
    let { error } = await supabase.from("attempts").insert(rows);
    // Before migration 0012 runs there is no chosen_text column: save without it.
    if (error && /chosen_text/.test(error.message)) {
      const withoutText = rows.map((row) => ({ question_id: row.question_id, chosen: row.chosen, correct: row.correct }));
      ({ error } = await supabase.from("attempts").insert(withoutText));
    }
    if (error) {
      console.error("Could not save the taster's answers:", error.message);
      return { ok: false, error: "Your answers couldn't be saved just now. Please try again." };
    }
  }
  return { ok: true, saved: rows.length, skipped: answers.length - rows.length };
}
