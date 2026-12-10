/**
 * A practice session lives in the URL: ?session=<id>.<id>.<id>&t=<start time, ms>.
 * Question ids only contain a-z, 0-9 and "-", so "." is a safe separator.
 * No database table is needed and a refresh doesn't lose your place.
 */

const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export type PracticeSession = { ids: string[]; startedAt: number };

export function encodeSession(ids: string[]): string {
  return ids.join(".");
}

/** Parses a session parameter, keeping only ids that exist (in order, without repeats). */
export function decodeSession(value: string | null | undefined, knownIds?: Set<string>): string[] {
  if (!value) return [];
  const seen = new Set<string>();
  return value.split(".").filter((id) => {
    if (!ID.test(id) || seen.has(id) || (knownIds && !knownIds.has(id))) return false;
    seen.add(id);
    return true;
  });
}

/**
 * How a session runs (39.4): "normal", or "incognito", where nothing is saved and the
 * answers are kept only in this browser for the results page. Carried as &mode= in the URL.
 */
export type SessionMode = "normal" | "incognito";

export function parseMode(value: string | null | undefined): SessionMode {
  return value === "incognito" ? "incognito" : "normal";
}

/** The query string for a session (without the leading "?"). */
export function sessionQuery(ids: string[], startedAt: number, mode: SessionMode = "normal"): string {
  const params = new URLSearchParams({ session: encodeSession(ids), t: String(startedAt) });
  if (mode !== "normal") params.set("mode", mode);
  return params.toString();
}

/** Where this question sits in the session, and what comes next. Null if it isn't in the session. */
export function sessionPosition(
  ids: string[],
  currentId: string,
): { index: number; total: number; nextId: string | null } | null {
  const index = ids.indexOf(currentId);
  if (index === -1) return null;
  return { index, total: ids.length, nextId: ids[index + 1] ?? null };
}

/** Reads the start time; falls back to 0 (count every attempt) if missing or invalid. */
export function parseStartedAt(value: string | null | undefined): number {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
}
