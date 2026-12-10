"use server";

import { updateTag } from "next/cache";
import { suspendedOr } from "@/lib/auth/suspension";
import { QUALITY_TAG } from "@/lib/quality/community";
import { getCurrentUser } from "@/lib/auth/user";
import { answerKeyOf, checkAnswer, type AnswerKey, type AnswerReveal } from "@/lib/questions/answer";
import {
  answerDistribution,
  followRenames,
  parseRenames,
  type AnswerDistribution,
} from "@/lib/questions/distribution";
import { estimateOf, optionEntries, type OptionLetter, type Question } from "@/lib/questions/types";
import { getQuestion } from "@/lib/questions/data";
import { difficultyDisplay, type DifficultyDisplay } from "@/lib/difficulty/elo";
import { getDifficultyData } from "@/lib/difficulty/data";
import { MILESTONE_EVERY, isMilestone, milestoneCount, milestoneKind } from "@/lib/donate/milestone";
import { addEmailReminderDue, isNoEmailAddress } from "@/lib/auth/no-email";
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
export async function submitAnswer(questionId: string, chosen: string, incognito = false): Promise<SubmitAnswerResult> {
  const time = stepTimer("submitAnswer");
  const question = await getQuestion(questionId);
  time("question");
  if (!question) return { ok: false, error: "That question no longer exists." };

  const reveal = checkAnswer(question, chosen);
  if (!reveal) return { ok: false, error: "Please choose one of the options." };

  // Always verify the user inside the action, not only in the proxy.
  // Incognito (39.4): marked, but not saved, so it changes no progress or rating.
  const [user, saved] = await Promise.all([getCurrentUser(), incognito ? true : saveAttempt(question, reveal)]);
  time("user and insert");
  if (!user) return { ok: false, error: "Please log in again to answer questions." };
  return { ok: true, reveal, saved };
}

/**
 * The answer and explanation, fetched while the question is being read so the result
 * shows the moment "Submit answer" is pressed (33.8). submitAnswer still marks and
 * saves the answer. Null if the question no longer exists.
 */
export async function getAnswerKey(questionId: string): Promise<AnswerKey | null> {
  // Question pages are for signed-in people; the check runs alongside the (cached) lookup.
  const [user, question] = await Promise.all([getCurrentUser(), getQuestion(questionId)]);
  return user && question ? answerKeyOf(question) : null;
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

/**
 * How everyone answered, by option text, carried through minor edits (0013). Falls back
 * to plain text counts (0012), and to none before that.
 */
async function loadDistribution(
  supabase: Awaited<ReturnType<typeof createClient>>,
  question: Question,
): Promise<AnswerDistribution | undefined> {
  const options = optionEntries(question);
  const [versioned, renames] = await Promise.all([
    supabase.rpc("answer_choice_counts_by_version", { p_question_id: question.id }),
    supabase.rpc("question_option_renames", { p_question_id: question.id }),
  ]);
  if (!versioned.error && !renames.error && versioned.data && renames.data) {
    const edits = renames.data.map((r) => ({ version: r.version, renames: parseRenames(r.renames) }));
    const followed = followRenames(versioned.data, edits, options.map(([, text]) => text));
    return answerDistribution(options, followed);
  }
  const counts = await supabase.rpc("answer_choice_counts", { p_question_id: question.id });
  return !counts.error && counts.data ? answerDistribution(options, counts.data) : undefined;
}

/**
 * The answer bars for someone revisiting a question they've already answered (39.6),
 * without answering again. Null unless they have an answer to it saved, so the bars
 * (which can hint at the answer) never show before a first try.
 */
export type RevisitBars = { options: [OptionLetter, string][]; distribution: AnswerDistribution };

export async function getRevisitDistribution(questionId: string): Promise<RevisitBars | null> {
  const question = await getQuestion(questionId);
  if (!question) return null;
  try {
    const supabase = await createClient();
    const [user, mine] = await Promise.all([
      getCurrentUser(),
      // A count only; RLS counts just this person's answers.
      supabase.from("attempts").select("question_id", { count: "exact", head: true }).eq("question_id", question.id),
    ]);
    if (!user || mine.error || !mine.count) return null;
    const distribution = await loadDistribution(supabase, question);
    return distribution ? { options: optionEntries(question), distribution } : null;
  } catch {
    return null;
  }
}

export type AnswerExtras = {
  distribution?: AnswerDistribution;
  difficulty?: DifficultyDisplay;
  askRating: boolean;
  /**
   * How many different questions this person has answered, for the thank-you every 100
   * (27.1, 35.1); only set when this was their first answer to this question.
   */
  answerCount?: number;
  /** Every answer this person has given, repeats included: only counted for the thank-you note (39.1). */
  answerTotal?: number;
  /** At answerCount, remind an account without an email to add one (39.13), instead of the write note. */
  addEmailReminder?: true;
};

/**
 * What's shown after right or wrong (task 23.1): how others answered, the measured
 * difficulty, and whether to ask for a rating. Called once the
 * result is on screen. The queries run together, and the Elo replay is reused for a
 * few minutes rather than redone on every answer (getDifficultyData).
 */
export async function getAnswerExtras(questionId: string, incognito = false): Promise<AnswerExtras> {
  const none: AnswerExtras = { askRating: false };
  const time = stepTimer("getAnswerExtras");
  const question = await getQuestion(questionId);
  if (!question) return none;

  try {
    const supabase = await createClient();
    // The sign-in check runs alongside: every query here is limited by the database's
    // own rules (signed-in only, and your own ratings), and nothing is
    // returned unless the check passes.
    const [user, distribution, rated, difficulty, questionsAnswered, tries] = await Promise.all([
      getCurrentUser(),
      loadDistribution(supabase, question),
      supabase.from("ratings").select("question_id").eq("question_id", question.id).limit(1),
      getDifficultyData(),
      // Different questions this person has answered, this one included (migration 0028).
      supabase.rpc("my_answered_question_count"),
      // A count only (no rows); RLS counts just this person's answers to this question.
      supabase.from("attempts").select("question_id", { count: "exact", head: true }).eq("question_id", question.id),
    ]);
    time("queries together");
    if (!user) return none;

    // Sometimes ask for a rating, but never for a question this user has already rated.
    const askRating = !rated.error && shouldAskForRating((rated.data ?? []).length > 0, Math.random());

    // Difficulty to show: measured once enough people have answered, otherwise the estimate.
    const measured = difficulty.measured.get(question.id);
    const shown = difficultyDisplay(estimateOf(question), measured);
    const answerCount = milestoneCount(
      questionsAnswered.error || typeof questionsAnswered.data !== "number" ? undefined : questionsAnswered.data,
      tries.error || tries.count === null ? undefined : tries.count,
    );
    // The "write a question" note can be turned off on the Account page (39.3). Read only
    // on those milestones (every 20), and shown if the setting can't be read.
    // No milestone notes in incognito (39.4): nothing was counted.
    let shownCount = incognito ? undefined : answerCount;
    // An account without an email is reminded to add one every 40, in place of the
    // "write a question" note (39.13), whatever that note's setting.
    const addEmailReminder = isNoEmailAddress(user.email) && addEmailReminderDue(shownCount, MILESTONE_EVERY);
    if (
      !addEmailReminder &&
      shownCount !== undefined &&
      isMilestone(shownCount) &&
      milestoneKind(shownCount) === "write"
    ) {
      const setting = await supabase.from("profiles").select("write_prompts").eq("id", user.id).maybeSingle();
      if (!setting.error && setting.data?.write_prompts === false) shownCount = undefined;
    }

    // Only on a thank-you milestone (rare), so ordinary answers don't pay for the count.
    let answerTotal: number | undefined;
    if (shownCount !== undefined && isMilestone(shownCount) && milestoneKind(shownCount) === "donate") {
      // A count only; RLS counts just this person's own answers.
      const total = await supabase.from("attempts").select("question_id", { count: "exact", head: true });
      if (!total.error && total.count !== null) answerTotal = total.count;
    }
    return {
      distribution,
      difficulty: shown,
      askRating,
      answerCount: shownCount,
      answerTotal,
      ...(addEmailReminder && { addEmailReminder: true }),
    };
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
