"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/user";
import { getDifficultyData } from "@/lib/difficulty/data";
import { difficultyDisplay } from "@/lib/difficulty/elo";
import {
  describeCriteria,
  matchesTags,
  normalizeOptions,
  parseSessionCount,
  selectQuestions,
  shortfallMessage,
} from "@/lib/practice/select";
import { decodeSession, parseMode, sessionQuery } from "@/lib/practice/session";
import { getMyAttempts } from "@/lib/progress/data";
import { latestAttempts } from "@/lib/progress/summary";
import { getCommunityQuality, isOutOfBank } from "@/lib/quality/community";
import { practiceWeight } from "@/lib/quality/ranking";
import { getAllQuestions, getTagCounts } from "@/lib/questions/data";
import { estimateOf } from "@/lib/questions/types";
import { stepTimer } from "@/lib/timing";
import type { DifficultyData } from "@/lib/difficulty/data";
import { ANY_EXAM, matchesExam } from "@/lib/questions/details";

/**
 * `shortfall` (51.1): fewer questions match than were asked for, so the form shows a warning
 * and "Continue with 7 questions" instead of starting straight away.
 */
export type PracticeFormState = { error?: string; shortfall?: { available: number; requested: number; message: string } };

/**
 * Chooses questions from the form's options and opens the first one. Only what the chosen
 * options need is loaded (42.4): with the usual choices (any difficulty, any question) that's
 * the bank and its community quality (ratings included), both cached, so starting doesn't
 * wait for the difficulty replay or the answer history.
 */
export async function startPractice(_prev: PracticeFormState, formData: FormData): Promise<PracticeFormState> {
  const time = stepTimer("startPractice");
  const [user, tagCounts] = await Promise.all([getCurrentUser(), getTagCounts()]);
  if (!user) return { error: "Please log in again to practise." };
  time("user and tags");

  // "Custom" with a typed number (50.1); checked here too, not only in the browser.
  const size = parseSessionCount(formData.get("count"), formData.get("customCount"));
  if ("error" in size) return { error: size.error };

  const options = normalizeOptions(
    {
      topics: formData.getAll("topics"),
      match: formData.get("match"),
      filter: formData.get("filter"),
      minLevel: formData.get("minLevel"),
      maxLevel: formData.get("maxLevel"),
      count: size.count,
      order: formData.get("order"),
      exam: formData.get("examChoice"),
      includeGeneral: formData.get("includeGeneral"),
    },
    // Any tag in the bank can be practised (tasks 20.3 and 23.2).
    tagCounts.map((t) => t.tag),
  );

  const needsAttempts = options.filter === "unanswered" || options.filter === "wrong";
  // The measured levels only matter when the difficulty range is narrowed.
  const needsLevels = options.minLevel > 1 || options.maxLevel < 5;
  const [community, all, mine, difficulty] = await Promise.all([
    getCommunityQuality(),
    getAllQuestions(),
    needsAttempts ? getMyAttempts() : Promise.resolve(null),
    needsLevels ? getDifficultyData() : Promise.resolve<DifficultyData | null>(null),
  ]);
  time(`data (answer history ${needsAttempts}, difficulty replay ${needsLevels})`);
  const ratingStats = community.ratings;
  // Questions hidden by low ratings or out of rotation after error reports are never practised.
  const questions = all.filter((q) => !isOutOfBank(q, community));

  if (needsAttempts && (!mine || !mine.ok)) {
    return {
      error: "Your answer history can't be loaded right now, so this filter isn't available. Try “Any question”.",
    };
  }

  const latestCorrect = new Map<string, boolean>();
  if (mine?.ok) for (const [id, a] of latestAttempts(mine.attempts)) latestCorrect.set(id, a.correct);

  const level = new Map(
    difficulty
      ? questions.map((q) => [q.id, difficultyDisplay(estimateOf(q), difficulty.measured.get(q.id)).level])
      : [],
  );

  const ids = selectQuestions(questions, options, {
    latestCorrect,
    ratingStats,
    level,
    weight: (id) => practiceWeight(community.visibility(id)),
  });
  time("choose");
  if (ids.length === 0) {
    const examChosen = options.exam && options.exam !== ANY_EXAM;
    const hint =
      examChosen && !questions.some((q) => matchesExam(q.exam, options.exam!, options.includeGeneral ?? true))
        ? " No questions are for that exam yet: try “Any exam”."
        : options.match === "all" && options.topics.length > 1 && !questions.some((q) => matchesTags(q.tags, options.topics, "all"))
        ? " No question has all of the ticked tags: try “Any of these tags”."
        : options.filter === "high-ranking"
        ? " No questions have enough ratings to count as high-ranking yet."
        : options.filter === "wrong"
          ? " You have no questions to retry."
          : options.filter === "unanswered"
            ? " You've answered every question that matches."
            : "";
    return { error: `No questions match those choices.${hint} Try widening them.` };
  }

  // Fewer match than asked for (51.1): say so, and start only once they choose to continue
  // with that many ("Continue with 7 questions" sends acceptFewer=7). If the choices changed
  // and a different number now matches, they're asked again.
  if (ids.length < options.count && Number(formData.get("acceptFewer")) !== ids.length) {
    return {
      shortfall: {
        available: ids.length,
        requested: options.count,
        message: shortfallMessage(ids.length, describeCriteria(options)),
      },
    };
  }

  // Incognito (39.4): carried in the address, so every question in the session knows.
  const mode = formData.get("incognito") === "on" ? "incognito" : "normal";
  // Exam mode (39.14): the whole set on one page, marked only when submitted.
  if (formData.get("exam") === "on") redirect(`/practice/exam?${sessionQuery(ids, Date.now(), mode)}`);
  redirect(`/questions/${ids[0]}?${sessionQuery(ids, Date.now(), mode)}`);
}

/** Starts a new session from a list of question ids (e.g. "retry the ones I got wrong"). */
export async function restartPractice(formData: FormData): Promise<void> {
  const known = new Set((await getAllQuestions()).map((q) => q.id));
  const ids = decodeSession(String(formData.get("session") ?? ""), known);
  if (ids.length === 0) redirect("/practice");
  redirect(`/questions/${ids[0]}?${sessionQuery(ids, Date.now(), parseMode(String(formData.get("mode") ?? "")))}`);
}
