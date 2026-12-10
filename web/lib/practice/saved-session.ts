import { decodeSession, encodeSession, parseMode, parseStartedAt, sessionQuery, type SessionMode } from "./session";

/**
 * Keeping your place in a practice session (26.4). The session itself still lives in
 * the URL (session.ts); this copy in the browser (localStorage) lets the header's
 * Practise link and the Practise page take you back to it after visiting other pages.
 * Kept in the browser rather than the database: it's only a bookmark, the URL already
 * holds everything, and it needs no migration or query on every page.
 * Pure functions here; the storage itself is in saved-session-store.ts.
 */

export type SavedSession = {
  ids: string[];
  startedAt: number;
  /** The question you were last on. */
  current: string;
  /** When you were last on it (ms); the session is forgotten after SAVED_SESSION_TTL_MS. */
  savedAt: number;
  /** Incognito sessions resume as incognito (39.4). */
  mode?: SessionMode;
};

/** Forget a session 24 hours after you last moved in it. */
export const SAVED_SESSION_TTL_MS = 24 * 60 * 60 * 1000;

/** The saved session for being on `current` in this URL session, or null if it isn't one. */
export function sessionFromUrl(
  questionId: string,
  sessionParam: string | null,
  startedAtParam: string | null,
  now: number,
  modeParam: string | null = null,
): SavedSession | null {
  const ids = decodeSession(sessionParam);
  if (!ids.includes(questionId)) return null;
  const saved: SavedSession = { ids, startedAt: parseStartedAt(startedAtParam), current: questionId, savedAt: now };
  const mode = parseMode(modeParam);
  return mode === "normal" ? saved : { ...saved, mode };
}

export function serializeSavedSession(s: SavedSession): string {
  return JSON.stringify({
    ids: encodeSession(s.ids),
    startedAt: s.startedAt,
    current: s.current,
    savedAt: s.savedAt,
    ...(s.mode && s.mode !== "normal" ? { mode: s.mode } : {}),
  });
}

/** Reads what was stored; null if missing, damaged, expired or from the future. */
export function parseSavedSession(raw: string | null, now: number): SavedSession | null {
  if (!raw) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof value !== "object" || value === null) return null;
  const v = value as Record<string, unknown>;
  if (typeof v.ids !== "string" || typeof v.current !== "string") return null;
  if (typeof v.startedAt !== "number" || typeof v.savedAt !== "number") return null;
  const ids = decodeSession(v.ids);
  if (!ids.includes(v.current)) return null;
  if (!Number.isFinite(v.savedAt) || v.savedAt > now + 60_000 || now - v.savedAt > SAVED_SESSION_TTL_MS) return null;
  const saved: SavedSession = { ids, startedAt: parseStartedAt(String(v.startedAt)), current: v.current, savedAt: v.savedAt };
  const mode = parseMode(typeof v.mode === "string" ? v.mode : null);
  return mode === "normal" ? saved : { ...saved, mode };
}

/** Where "Resume" goes: the question you were on, in the same session. */
export function resumeHref(s: SavedSession): string {
  return `/questions/${s.current}?${sessionQuery(s.ids, s.startedAt, s.mode)}`;
}

/** "question 3 of 10" numbers. */
export function savedPosition(s: SavedSession): { number: number; total: number } {
  return { number: s.ids.indexOf(s.current) + 1, total: s.ids.length };
}
