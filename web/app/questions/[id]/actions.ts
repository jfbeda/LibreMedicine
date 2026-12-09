"use server";

import { updateTag } from "next/cache";
import { suspendedOr } from "@/lib/auth/suspension";
import { QUALITY_TAG } from "@/lib/quality/community";
import { getCurrentUser } from "@/lib/auth/user";
import { checkAnswer, type AnswerReveal } from "@/lib/questions/answer";
import {
  answerDistribution,
  followRenames,
  parseRenames,
  type AnswerDistribution,
} from "@/lib/questions/distribution";
import { estimateOf, optionEntries, type Question } from "@/lib/questions/types";
import { getQuestion } from "@/lib/questions/data";
import { difficultyDisplay, shouldAskDifficulty, type DifficultyDisplay } from "@/lib/difficulty/elo";
import { getDifficultyData } from "@/lib/difficulty/data";
import { parseRating, shouldAskForRating } from "@/lib/quality/prompt";
import { parseReport, type ReportInput } from "@/lib/reports/report";
import { createClient } from "@/lib/supabase/server";
import { stepTimer } from "@/lib/timing";

export type SubmitAnswerResult =
  | { ok: true; reveal: AnswerReveal; saved: boolean }
  | { ok: false; error: string };

/**
 * Checks an answer on the server, saves the attempt, and returns right or wrong with
 * the explanation. The browser never receives the answer before submitting.
 *
 * Kept to one round trip to the database (task 23.1): the sign-in check and the insert
 * run together (the database checks the session token on the insert too, so nothing
 * is saved for someone who isn't signed in). The extras (answer bars, measured
 * difficulty, rating and difficulty prompts) load afterwards with getAnswerExtras.
 */
export async function submitAnswer(questionId: string, chosen: string): Promise<SubmitAnswerResult> {
  const time = stepTimer("submitAnswer");
  const question = await getQuestion(questionId);
  time("question");
  if (!question) return { ok: false, error: "That question no longer exists." };

  const reveal = checkAnswer(question, chosen);
  if (!reveal) return { ok: false, error: "Please choose one of the options." };

  // Always verify the user inside the action, not only in the proxy.
  const [user, saved] = await Promise.all([getCurrentUser(), saveAttempt(question, reveal)]);
  time("user and insert");
  if (!user) return { ok: false, error: "Please log in again to answer questions." };
  return { ok: true, reveal, saved };
}

/** Inserts the attempt; true if it was saved. */
async function saveAttempt(question: Question, reveal: AnswerReveal): Promise<boolean> {
  try {
    const supabase = await createClient();
    const attempt = { question_id: question.id, chosen: reveal.chosen, correct: reveal.correct };
    let { error } = await supabase
      .from("attempts")
      .insert({ ...attempt, chosen_text: question.options[reveal.chosen] ?? null });
    // Before migration 0012 runs there is no chosen_text column: save the attempt without it.
    if (error && /chosen_text/.test(error.message)) ({ error } = await supabase.from("attempts").insert(attempt));
    if (error && error.code !== "42501") console.error("Could not save attempt:", error.message); // 42501: not signed in
    return !error;
  } catch (error) {
    console.error("Could not save attempt:", error);
    return false;
  }
}

export type AnswerExtras = {
  distribution?: AnswerDistribution;
  difficulty?: DifficultyDisplay;
  askRating: boolean;
  askDifficulty: boolean;
  /** How many answers this person has saved in all, for the thank-you every 100 (27.1). */
  answerCount?: number;
};

/**
 * What's shown after right or wrong (task 23.1): how others answered, the measured
 * difficulty, and whether to ask for a rating or "how hard was this?". Called once the
 * result is on screen. The queries run together, and the Elo replay is reused for a
 * few minutes rather than redone on every answer (getDifficultyData).
 */
export async function getAnswerExtras(questionId: string): Promise<AnswerExtras> {
  const none: AnswerExtras = { askRating: false, askDifficulty: false };
  const time = stepTimer("getAnswerExtras");
  const question = await getQuestion(questionId);
  if (!question) return none;

  try {
    const supabase = await createClient();
    const options = optionEntries(question);
    // The sign-in check runs alongside: every query here is limited by the database's
    // own rules (signed-in only, and your own ratings and votes), and nothing is
    // returned unless the check passes.
    const [user, versioned, renames, rated, voted, difficulty, answers] = await Promise.all([
      getCurrentUser(),
      supabase.rpc("answer_choice_counts_by_version", { p_question_id: question.id }),
      supabase.rpc("question_option_renames", { p_question_id: question.id }),
      supabase.from("ratings").select("question_id").eq("question_id", question.id).limit(1),
      supabase.from("difficulty_votes").select("question_id").eq("question_id", question.id).limit(1),
      getDifficultyData(),
      // A count only (no rows); RLS counts just this person's answers, this one included.
      supabase.from("attempts").select("question_id", { count: "exact", head: true }),
    ]);
    time("queries together");
    if (!user) return none;

    // How everyone answered, by option text, carried through minor edits (0013).
    // Falls back to plain text counts (0012), and to none before that.
    let distribution: AnswerDistribution | undefined;
    if (!versioned.error && !renames.error && versioned.data && renames.data) {
      const edits = renames.data.map((r) => ({ version: r.version, renames: parseRenames(r.renames) }));
      const followed = followRenames(versioned.data, edits, options.map(([, text]) => text));
      distribution = answerDistribution(options, followed);
    } else {
      const counts = await supabase.rpc("answer_choice_counts", { p_question_id: question.id });
      if (!counts.error && counts.data) distribution = answerDistribution(options, counts.data);
    }

    // Sometimes ask for a rating, but never for a question this user has already rated.
    const askRating = !rated.error && shouldAskForRating((rated.data ?? []).length > 0, Math.random());

    // Difficulty to show: measured once enough people have answered, otherwise the estimate.
    const measured = difficulty.measured.get(question.id);
    const shown = difficultyDisplay(estimateOf(question), measured, difficulty.votes.get(question.id));

    // While data is thin, sometimes ask "how hard was this?" (never with a rating prompt).
    const askDifficulty =
      !voted.error &&
      shouldAskDifficulty({
        people: measured?.people ?? 0,
        alreadyVoted: (voted.data ?? []).length > 0,
        askingRating: askRating,
        roll: Math.random(),
      });
    const answerCount = answers.error || answers.count === null ? undefined : answers.count;
    return { distribution, difficulty: shown, askRating, askDifficulty, answerCount };
  } catch (error) {
    console.error("Could not load answer extras:", error);
    return none;
  }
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
      return { ok: false, error: suspendedOr(error, "Your rating couldn't be saved. Please try again later.") };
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
      return { ok: false, error: suspendedOr(error, "Your answer couldn't be saved. Please try again later.") };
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
      return { ok: false, problems: [suspendedOr(error, "Your report couldn't be saved right now. Please try again later.")] };
    }
    updateTag(QUALITY_TAG);
    return { ok: true };
  } catch (error) {
    console.error("Could not save report:", error);
    return { ok: false, problems: ["Your report couldn't be saved right now. Please try again later."] };
  }
}
