"use server";

import { answerKeyOf, checkAnswer, type AnswerKey } from "@/lib/questions/answer";
import { getListedQuestions } from "@/lib/questions/data";
import type { SubmitAnswerResult } from "@/app/questions/[id]/actions";

/**
 * Checks an answer for "Try 10 questions" (26.2) and saves nothing: no attempt, rating
 * or difficulty vote, and it never opens a database session. So these answers never
 * count towards rankings, difficulty or the answer bars. Only listed questions (not
 * hidden, out of rotation or deleted) can be checked.
 */
export async function checkTryAnswer(questionId: string, chosen: string): Promise<SubmitAnswerResult> {
  const { questions } = await getListedQuestions();
  const question = questions.find((q) => q.id === questionId);
  if (!question) return { ok: false, error: "That question isn't available any more." };
  const reveal = checkAnswer(question, chosen);
  if (!reveal) return { ok: false, error: "Please choose one of the options." };
  return { ok: true, reveal, saved: false };
}

/** The answer key for a listed question, fetched while it's read (33.8), as on question pages. */
export async function getTryAnswerKey(questionId: string): Promise<AnswerKey | null> {
  const { questions } = await getListedQuestions();
  const question = questions.find((q) => q.id === questionId);
  return question ? answerKeyOf(question) : null;
}
