"use server";

import { getCurrentUser } from "@/lib/auth/user";
import { checkAnswer, type AnswerReveal } from "@/lib/questions/answer";
import { getQuestion } from "@/lib/questions/data";
import { createClient } from "@/lib/supabase/server";

export type SubmitAnswerResult = { ok: true; reveal: AnswerReveal; saved: boolean } | { ok: false; error: string };

/**
 * Checks an answer on the server, saves the attempt, and returns the result with
 * the explanation. The browser never receives the answer before submitting.
 */
export async function submitAnswer(questionId: string, chosen: string): Promise<SubmitAnswerResult> {
  // Always verify the user inside the action, not only in the proxy.
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in again to answer questions." };

  const question = await getQuestion(questionId);
  if (!question) return { ok: false, error: "That question no longer exists." };

  const reveal = checkAnswer(question, chosen);
  if (!reveal) return { ok: false, error: "Please choose one of the options." };

  let saved = false;
  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("attempts")
      .insert({ question_id: question.id, chosen: reveal.chosen, correct: reveal.correct });
    saved = !error;
    if (error) console.error("Could not save attempt:", error.message);
  } catch (error) {
    console.error("Could not save attempt:", error);
  }

  return { ok: true, reveal, saved };
}
