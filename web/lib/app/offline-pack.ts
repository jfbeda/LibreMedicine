/**
 * Offline practice in the phone apps (task 32.5).
 *
 * While the app is online, the site saves a small set of questions on the phone
 * (the Preferences plugin, which the app's own offline screen can read too). The
 * offline screen, mobile/www/offline.html, lets people answer them with no
 * connection and queues their answers; when the site loads again, the queue is
 * sent and each answer is marked on the server against the live question.
 *
 * The saved questions include their answers, so they can be marked offline. That's
 * acceptable: the bank is open (every question and answer is public in the
 * repository); keeping the answer back online is about not spoiling a question, and
 * people only see the answer here after choosing.
 *
 * mobile/www/offline.html reads these formats: keep them in step (PACK_VERSION).
 */
import { citationLabel, splitCitations } from "@/lib/questions/citations";
import { fillPlaceholders } from "@/lib/questions/placeholders";
import { OPTION_LETTERS, optionEntries, type OptionLetter, type Question } from "@/lib/questions/types";

export const OFFLINE_PACK_KEY = "lm-offline-pack";
export const OFFLINE_QUEUE_KEY = "lm-offline-queue";
export const PACK_VERSION = 1;
/** How many questions are saved for offline practice. */
export const OFFLINE_PACK_SIZE = 30;
/** Most answers kept waiting to be sent (oldest are kept; later ones are dropped). */
export const OFFLINE_QUEUE_MAX = 200;
/** A saved pack older than this is refreshed when the app is online. */
export const PACK_REFRESH_MS = 12 * 60 * 60 * 1000;

export type OfflineQuestion = {
  id: string;
  /** The stem, one string per paragraph. */
  stem: string[];
  options: { letter: OptionLetter; text: string }[];
  answer: OptionLetter;
  /** The explanation, one string per paragraph, placeholders filled in and citations as "[1]". */
  explanation: string[];
  /** Why each option is right or wrong, where the question has it. */
  reasons: Partial<Record<OptionLetter, string>>;
};

export type OfflinePack = {
  version: typeof PACK_VERSION;
  /** Whose pack this is: answers from it are only sent for the same account. */
  user: string;
  /** When it was saved (milliseconds since 1970). */
  savedAt: number;
  questions: OfflineQuestion[];
};

export type QueuedAnswer = { id: string; chosen: OptionLetter; user: string };

/** Text as the site shows it: paragraphs split on blank lines, citations as "[1, 3]". */
export function toParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) =>
      splitCitations(p.replace(/\s*\n\s*/g, " ").trim())
        .map((part) => (part.kind === "text" ? part.text : citationLabel(part)))
        .join(""),
    )
    .filter(Boolean);
}

/** The offline form of a question, or null for one that can't be practised offline (it has an image). */
export function toOfflineQuestion(q: Question): OfflineQuestion | null {
  if (q.image) return null;
  const reasons: Partial<Record<OptionLetter, string>> = {};
  for (const [letter, text] of Object.entries(q.option_explanations ?? {}) as [OptionLetter, string][]) {
    const filled = toParagraphs(fillPlaceholders(text, q.answer)).join(" ");
    if (filled && q.options[letter] !== undefined) reasons[letter] = filled;
  }
  return {
    id: q.id,
    stem: toParagraphs(q.stem),
    options: optionEntries(q).map(([letter, text]) => ({ letter, text })),
    answer: q.answer,
    explanation: toParagraphs(fillPlaceholders(q.explanation, q.answer)),
    reasons,
  };
}

/**
 * Chooses which questions to save: ones this person hasn't answered first, then the
 * rest, each in ranking order (`rank` is higher for better questions). Questions with
 * images are skipped.
 */
export function pickOfflineQuestions(
  questions: Question[],
  rank: (id: string) => number,
  answered: Set<string>,
  count = OFFLINE_PACK_SIZE,
): OfflineQuestion[] {
  const ordered = [...questions].sort(
    (a, b) =>
      Number(answered.has(a.id)) - Number(answered.has(b.id)) || rank(b.id) - rank(a.id) || a.id.localeCompare(b.id),
  );
  const picked: OfflineQuestion[] = [];
  for (const q of ordered) {
    if (picked.length >= count) break;
    const offline = toOfflineQuestion(q);
    if (offline) picked.push(offline);
  }
  return picked;
}

/** True when the saved pack is missing, unreadable, someone else's, or old. */
export function packNeedsRefresh(raw: string | null | undefined, user: string, now: number): boolean {
  const pack = parsePack(raw);
  return !pack || pack.user !== user || now - pack.savedAt > PACK_REFRESH_MS;
}

/** Reads a saved pack, or null if it's missing or not in the current format. */
export function parsePack(raw: string | null | undefined): OfflinePack | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<OfflinePack>;
    if (
      data?.version !== PACK_VERSION ||
      typeof data.user !== "string" ||
      typeof data.savedAt !== "number" ||
      !Array.isArray(data.questions)
    ) {
      return null;
    }
    return data as OfflinePack;
  } catch {
    return null;
  }
}

function isLetter(value: unknown): value is OptionLetter {
  return typeof value === "string" && (OPTION_LETTERS as string[]).includes(value);
}

/**
 * Reads the queue of answers given offline. Anything malformed is dropped; only the
 * first answer to each question is kept (it's the one that counts), up to OFFLINE_QUEUE_MAX.
 */
export function parseQueue(raw: unknown): QueuedAnswer[] {
  let data: unknown = raw;
  if (typeof raw === "string") {
    try {
      data = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(data)) return [];
  const seen = new Set<string>();
  const queue: QueuedAnswer[] = [];
  for (const item of data) {
    if (queue.length >= OFFLINE_QUEUE_MAX) break;
    const { id, chosen, user } = (item ?? {}) as Record<string, unknown>;
    if (typeof id !== "string" || !id || id.length > 200 || !isLetter(chosen) || typeof user !== "string") continue;
    if (seen.has(id)) continue;
    seen.add(id);
    queue.push({ id, chosen, user });
  }
  return queue;
}
