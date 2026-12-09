"use server";

import { getCurrentUser } from "@/lib/auth/user";
import {
  type OfflinePack,
  OFFLINE_PACK_SIZE,
  PACK_VERSION,
  parseQueue,
  pickOfflineQuestions,
} from "@/lib/app/offline-pack";
import { answeredIds } from "@/lib/progress/answered";
import { getMyAttempts } from "@/lib/progress/data";
import { rankScore } from "@/lib/quality/ranking";
import { checkAnswer } from "@/lib/questions/answer";
import { getListedQuestions, getQuestion } from "@/lib/questions/data";
import { createClient } from "@/lib/supabase/server";

export type PackResult = { ok: true; pack: OfflinePack } | { ok: false };

/**
 * The questions to save on the phone for offline practice (task 32.5): listed
 * questions only (not hidden, out of rotation or deleted), unanswered ones first.
 */
export async function getOfflinePack(): Promise<PackResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false };
  try {
    const [{ questions, community }, mine] = await Promise.all([getListedQuestions(), getMyAttempts()]);
    const answered = mine.ok ? answeredIds(mine.attempts) : new Set<string>();
    const picked = pickOfflineQuestions(
      questions,
      (id) => rankScore(community.ratings.get(id)),
      answered,
      OFFLINE_PACK_SIZE,
    );
    return { ok: true, pack: { version: PACK_VERSION, user: user.id, savedAt: Date.now(), questions: picked } };
  } catch (error) {
    console.error("Could not build the offline pack:", error);
    return { ok: false };
  }
}

export type SendResult = { ok: true; saved: number } | { ok: false };

/**
 * Saves answers given offline. Each is marked here against the live question, never
 * trusted from the phone; answers from another account's queue, to questions that no
 * longer exist, or to options that no longer exist are dropped. `ok` means the queue
 * can be cleared.
 */
export async function sendOfflineAnswers(queue: unknown): Promise<SendResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false };

  const answers = parseQueue(queue).filter((a) => a.user === user.id);
  const rows = [];
  for (const a of answers) {
    const question = await getQuestion(a.id);
    const reveal = question && checkAnswer(question, a.chosen);
    if (question && reveal) {
      rows.push({
        question_id: question.id,
        chosen: reveal.chosen,
        correct: reveal.correct,
        chosen_text: question.options[reveal.chosen] ?? null,
      });
    }
  }
  if (rows.length === 0) return { ok: true, saved: 0 };

  try {
    const supabase = await createClient();
    const { error } = await supabase.from("attempts").insert(rows);
    if (error) {
      console.error("Could not save offline answers:", error.message);
      return { ok: false };
    }
    return { ok: true, saved: rows.length };
  } catch (error) {
    console.error("Could not save offline answers:", error);
    return { ok: false };
  }
}

/** The signed-in user's id, or null: lets the app tell whether its saved pack is theirs. */
export async function offlineUser(): Promise<string | null> {
  return (await getCurrentUser())?.id ?? null;
}
