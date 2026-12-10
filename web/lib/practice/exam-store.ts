/**
 * Exam mode's state in this browser (39.14): the choices made so far, and the results
 * once submitted, per session (keyed by its start time), so a refresh or a lost
 * connection doesn't lose an exam in progress. The latest 5 sessions are kept.
 */
import type { OptionLetter } from "@/lib/questions/types";
import type { ExamResult } from "./exam";

export const EXAM_KEY = "lm-exams";
const KEEP = 5;
const CHANGE_EVENT = "lm-exam-change";

type Stored = Record<string, { choices?: Record<string, OptionLetter>; flags?: string[]; result?: ExamResult }>;

function parseAll(raw: string | null): Stored {
  if (!raw) return {};
  try {
    const value: unknown = JSON.parse(raw);
    return value && typeof value === "object" && !Array.isArray(value) ? (value as Stored) : {};
  } catch {
    return {};
  }
}

/** One session's stored entry, from the stored text (empty if none). */
export function examEntry(
  raw: string | null,
  startedAt: number,
): { choices?: unknown; flags?: unknown; result?: unknown } {
  return parseAll(raw)[String(startedAt)] ?? {};
}

function update(startedAt: number, change: (entry: Stored[string]) => Stored[string]): void {
  try {
    const all = parseAll(window.localStorage.getItem(EXAM_KEY));
    const key = String(startedAt);
    all[key] = change(all[key] ?? {});
    const kept = Object.keys(all)
      .sort((a, b) => Number(b) - Number(a))
      .slice(0, KEEP);
    const trimmed: Stored = {};
    for (const k of kept) trimmed[k] = all[k];
    window.localStorage.setItem(EXAM_KEY, JSON.stringify(trimmed));
  } catch {
    // Storage full or blocked: the exam still works until the page is closed.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function saveExamChoices(startedAt: number, choices: Record<string, OptionLetter>): void {
  update(startedAt, (entry) => ({ ...entry, choices }));
}

/** Questions flagged to come back to before submitting (40.2). */
export function saveExamFlags(startedAt: number, flags: string[]): void {
  update(startedAt, (entry) => ({ ...entry, flags }));
}

export function saveExamResult(startedAt: number, result: ExamResult): void {
  update(startedAt, (entry) => ({ ...entry, result }));
}

/** The stored text as it is (a stable value for useSyncExternalStore); null if blocked or empty. */
export function readExamRaw(): string | null {
  try {
    return window.localStorage.getItem(EXAM_KEY);
  } catch {
    return null;
  }
}

/** Changes from this tab (saves above) and from other tabs. */
export function subscribeExam(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}
