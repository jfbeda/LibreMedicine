"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/user";
import { getDifficultyData } from "@/lib/difficulty/data";
import { difficultyDisplay } from "@/lib/difficulty/elo";
import { matchesTags, normalizeOptions, selectQuestions } from "@/lib/practice/select";
import { decodeSession, parseMode, sessionQuery } from "@/lib/practice/session";
import { getMyAttempts } from "@/lib/progress/data";
import { latestAttempts } from "@/lib/progress/summary";
import { getRatingStats } from "@/lib/quality/data";
import { getCommunityQuality, isOutOfBank } from "@/lib/quality/community";
import { practiceWeight } from "@/lib/quality/ranking";
import { getAllQuestions, getTagCounts } from "@/lib/questions/data";
import { estimateOf } from "@/lib/questions/types";
import { ANY_EXAM, matchesExam } from "@/lib/questions/details";

export type PracticeFormState = { error?: string };

/** Chooses questions from the form's options and opens the first one. */
export async function startPractice(_prev: PracticeFormState, formData: FormData): Promise<PracticeFormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please log in again to practise." };

  const options = normalizeOptions(
    {
      topics: formData.getAll("topics"),
      match: formData.get("match"),
      filter: formData.get("filter"),
      minLevel: formData.get("minLevel"),
      maxLevel: formData.get("maxLevel"),
      count: formData.get("count"),
      order: formData.get("order"),
      exam: formData.get("examChoice"),
      includeGeneral: formData.get("includeGeneral"),
    },
    // Any tag in the bank can be practised (tasks 20.3 and 23.2).
    (await getTagCounts()).map((t) => t.tag),
  );

  // Questions hidden by low ratings or out of rotation after error reports are never practised.
  const community = await getCommunityQuality();
  const questions = (await getAllQuestions()).filter((q) => !isOutOfBank(q, community));
  const needsAttempts = options.filter === "unanswered" || options.filter === "wrong";
  const [mine, ratingStats, difficulty] = await Promise.all([
    needsAttempts ? getMyAttempts() : Promise.resolve(null),
    getRatingStats(),
    getDifficultyData(),
  ]);

  if (needsAttempts && (!mine || !mine.ok)) {
    return {
      error: "Your answer history can't be loaded right now, so this filter isn't available. Try “Any question”.",
    };
  }

  const latestCorrect = new Map<string, boolean>();
  if (mine?.ok) for (const [id, a] of latestAttempts(mine.attempts)) latestCorrect.set(id, a.correct);

  const level = new Map(
    questions.map((q) => [
      q.id,
      difficultyDisplay(estimateOf(q), difficulty.measured.get(q.id)).level,
    ]),
  );

  const ids = selectQuestions(questions, options, {
    latestCorrect,
    ratingStats,
    level,
    weight: (id) => practiceWeight(community.visibility(id)),
  });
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
