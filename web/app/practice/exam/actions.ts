"use server";

import { getCurrentUser } from "@/lib/auth/user";
import { getDifficultyData } from "@/lib/difficulty/data";
import { guessChance, levelToRating } from "@/lib/difficulty/elo";
import { expectedScoreCurve, parseExamChoices, type ExamQuestionResult, type ExamResult } from "@/lib/practice/exam";
import { MAX_SESSION } from "@/lib/practice/select";
import { decodeSession, parseStartedAt } from "@/lib/practice/session";
import { answerKeyOf, checkAnswer } from "@/lib/questions/answer";
import { getAllQuestions } from "@/lib/questions/data";
import { estimateOf, optionEntries } from "@/lib/questions/types";
import { createClient } from "@/lib/supabase/server";

export type SubmitExamResult = { ok: true; result: ExamResult } | { ok: false; error: string };

/**
 * Marks a whole exam at once (39.14): nothing about the answers reaches the browser
 * before this. Saves every answered question as an ordinary attempt, unless the session
 * is incognito, and returns the score with the curve of expected scores.
 */
export async function submitExam(
  session: string,
  startedAtText: string,
  rawChoices: unknown,
  incognito: boolean,
): Promise<SubmitExamResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in again to submit your exam. Your answers are kept in this browser." };

  const all = await getAllQuestions();
  const byId = new Map(all.map((q) => [q.id, q]));
  const ids = decodeSession(session, new Set(byId.keys())).slice(0, MAX_SESSION);
  if (ids.length === 0) return { ok: false, error: "These questions no longer exist. Please start a new exam." };
  const choices = parseExamChoices(rawChoices, ids);

  const questions: ExamQuestionResult[] = [];
  const attempts: { question_id: string; chosen: string; correct: boolean; chosen_text: string | null }[] = [];
  for (const id of ids) {
    const q = byId.get(id)!;
    const key = answerKeyOf(q);
    const options = new Map(optionEntries(q));
    const reveal = choices[id] ? checkAnswer(q, choices[id]) : null;
    const chosen = reveal ? reveal.chosen : null;
    questions.push({
      id,
      chosen,
      chosenText: chosen ? (options.get(chosen) ?? null) : null,
      answer: key.answer,
      answerText: options.get(key.answer) ?? "",
      correct: reveal?.correct ?? false,
    });
    if (reveal) attempts.push({ question_id: id, chosen: reveal.chosen, correct: reveal.correct, chosen_text: options.get(reveal.chosen) ?? null });
  }

  let saved = false;
  if (!incognito && attempts.length > 0) {
    try {
      const supabase = await createClient();
      let { error } = await supabase.from("attempts").insert(attempts);
      // Before migration 0012 there is no chosen_text column (as for single answers).
      if (error && /chosen_text/.test(error.message)) {
        ({ error } = await supabase.from("attempts").insert(attempts.map(({ question_id, chosen, correct }) => ({ question_id, chosen, correct }))));
      }
      if (error) console.error("Could not save exam answers:", error.message);
      saved = !error;
    } catch (error) {
      console.error("Could not save exam answers:", error);
    }
  }

  const difficulty = await getDifficultyData();
  const { curve, people } = expectedScoreCurve(
    difficulty.users,
    ids.map((id) => {
      const q = byId.get(id)!;
      return {
        rating: difficulty.measured.get(id)?.rating ?? levelToRating(estimateOf(q)),
        guess: guessChance(optionEntries(q).length),
      };
    }),
  );

  const startedAt = parseStartedAt(startedAtText);
  const seconds = startedAt > 0 ? Math.max(0, Math.round((Date.now() - startedAt) / 1000)) : null;
  return {
    ok: true,
    result: {
      questions,
      score: questions.filter((q) => q.correct).length,
      total: questions.length,
      seconds,
      curve,
      people,
      saved: !incognito && saved,
    },
  };
}
