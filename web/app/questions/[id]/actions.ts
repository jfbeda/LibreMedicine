"use server";

import { updateTag } from "next/cache";
import { QUALITY_TAG } from "@/lib/quality/community";
import { getCurrentUser } from "@/lib/auth/user";
import { checkAnswer, type AnswerReveal } from "@/lib/questions/answer";
import { answerDistribution, followRenames, parseRenames } from "@/lib/questions/distribution";
import { optionEntries } from "@/lib/questions/types";
import { getAllQuestions, getQuestion } from "@/lib/questions/data";
import { difficultyDisplay, shouldAskDifficulty } from "@/lib/difficulty/elo";
import { getDifficultyData } from "@/lib/difficulty/data";
import { parseRating, shouldAskForRating } from "@/lib/quality/prompt";
import { parseReport, type ReportInput } from "@/lib/reports/report";
import { createClient } from "@/lib/supabase/server";

export type SubmitAnswerResult =
  | { ok: true; reveal: AnswerReveal; saved: boolean; askRating: boolean; askDifficulty: boolean }
  | { ok: false; error: string };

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
  let askRating = false;
  let askDifficulty = false;
  try {
    const supabase = await createClient();
    const attempt = { question_id: question.id, chosen: reveal.chosen, correct: reveal.correct };
    let { error } = await supabase
      .from("attempts")
      .insert({ ...attempt, chosen_text: question.options[reveal.chosen] ?? null });
    // Before migration 0012 runs there is no chosen_text column: save the attempt without it.
    if (error && /chosen_text/.test(error.message)) ({ error } = await supabase.from("attempts").insert(attempt));
    saved = !error;
    if (error) console.error("Could not save attempt:", error.message);

    // How everyone answered, by option text, carried through minor edits (0013).
    // Falls back to plain text counts (0012), and to none before that.
    const options = optionEntries(question);
    const [versioned, renames] = await Promise.all([
      supabase.rpc("answer_choice_counts_by_version", { p_question_id: question.id }),
      supabase.rpc("question_option_renames", { p_question_id: question.id }),
    ]);
    if (!versioned.error && !renames.error && versioned.data && renames.data) {
      const edits = renames.data.map((r) => ({ version: r.version, renames: parseRenames(r.renames) }));
      const followed = followRenames(versioned.data, edits, options.map(([, text]) => text));
      reveal.distribution = answerDistribution(options, followed);
    } else {
      const counts = await supabase.rpc("answer_choice_counts", { p_question_id: question.id });
      if (!counts.error && counts.data) reveal.distribution = answerDistribution(options, counts.data);
    }

    // Sometimes ask for a rating, but never for a question this user has already rated.
    const rated = await supabase.from("ratings").select("question_id").eq("question_id", question.id).limit(1);
    if (!rated.error) askRating = shouldAskForRating((rated.data ?? []).length > 0, Math.random());

    // Difficulty to show: measured once enough people have answered, otherwise the estimate.
    const difficulty = await getDifficultyData(await getAllQuestions());
    const measured = difficulty.measured.get(question.id);
    reveal.difficulty = difficultyDisplay(question.difficulty_estimate, measured, difficulty.votes.get(question.id));

    // While data is thin, sometimes ask "how hard was this?" (never with a rating prompt).
    const voted = await supabase.from("difficulty_votes").select("question_id").eq("question_id", question.id).limit(1);
    if (!voted.error) {
      askDifficulty = shouldAskDifficulty({
        people: measured?.people ?? 0,
        alreadyVoted: (voted.data ?? []).length > 0,
        askingRating: askRating,
        roll: Math.random(),
      });
    }
  } catch (error) {
    console.error("Could not save attempt:", error);
  }

  return { ok: true, reveal, saved, askRating, askDifficulty };
}

export type RateResult = { ok: true } | { ok: false; error: string };

/** Saves (or updates) the user's rating of a question. */
export async function rateQuestion(
  questionId: string,
  input: { stars: number; unclear: boolean; unhelpfulExplanation: boolean },
): Promise<RateResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in again to rate questions." };

  const question = await getQuestion(questionId);
  if (!question) return { ok: false, error: "That question no longer exists." };

  const rating = parseRating(input);
  if (!rating) return { ok: false, error: "Please choose between 1 and 5 stars." };

  try {
    const supabase = await createClient();
    const { error } = await supabase.from("ratings").upsert(
      {
        user_id: user.id,
        question_id: question.id,
        stars: rating.stars,
        unclear: rating.unclear,
        unhelpful_explanation: rating.unhelpfulExplanation,
      },
      { onConflict: "user_id,question_id" },
    );
    if (error) {
      console.error("Could not save rating:", error.message);
      return { ok: false, error: "Your rating couldn't be saved. Please try again later." };
    }
    updateTag(QUALITY_TAG);
    return { ok: true };
  } catch (error) {
    console.error("Could not save rating:", error);
    return { ok: false, error: "Your rating couldn't be saved. Please try again later." };
  }
}

/** Records the user's "how hard was this?" answer (1 very easy - 5 very hard), once per question. */
export async function voteDifficulty(questionId: string, level: number): Promise<RateResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in again." };

  const question = await getQuestion(questionId);
  if (!question) return { ok: false, error: "That question no longer exists." };
  if (!Number.isInteger(level) || level < 1 || level > 5) return { ok: false, error: "Please choose a level." };

  try {
    const supabase = await createClient();
    const { error } = await supabase.from("difficulty_votes").insert({ question_id: question.id, level });
    // A duplicate means they already voted: treat as done.
    if (error && error.code !== "23505") {
      console.error("Could not save difficulty vote:", error.message);
      return { ok: false, error: "Your answer couldn't be saved. Please try again later." };
    }
    return { ok: true };
  } catch (error) {
    console.error("Could not save difficulty vote:", error);
    return { ok: false, error: "Your answer couldn't be saved. Please try again later." };
  }
}

export type ReportResult = { ok: true } | { ok: false; problems: string[] };

/** Saves an error report for a question; it counts as a flag and appears on the Moderation page. */
export async function reportError(questionId: string, input: ReportInput): Promise<ReportResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, problems: ["Please log in again to report an error."] };

  const question = await getQuestion(questionId);
  if (!question) return { ok: false, problems: ["That question no longer exists."] };

  const parsed = parseReport(input);
  if (!parsed.ok) return parsed;

  try {
    const supabase = await createClient();
    const { error } = await supabase.from("reports").insert({ question_id: question.id, ...parsed.report });
    if (error) {
      console.error("Could not save report:", error.message);
      return { ok: false, problems: ["Your report couldn't be saved right now. Please try again later."] };
    }
    updateTag(QUALITY_TAG);
    return { ok: true };
  } catch (error) {
    console.error("Could not save report:", error);
    return { ok: false, problems: ["Your report couldn't be saved right now. Please try again later."] };
  }
}
