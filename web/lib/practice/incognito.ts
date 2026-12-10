/**
 * Incognito practice (39.4): nothing is saved to the account, so the results page can't
 * read the answers from the database. Instead each answer is kept in this browser
 * (localStorage), under the session's start time, and only the latest few sessions are
 * kept. Pure functions here; the storage itself is in incognito-store.ts.
 */

export const INCOGNITO_KEY = "lm-incognito-answers";
/** Sessions kept; older ones are dropped. */
export const INCOGNITO_SESSIONS_KEPT = 5;

/** Question id -> right or wrong (the latest answer), per session start time. */
export type IncognitoAnswers = Record<string, Record<string, boolean>>;

export function parseIncognito(raw: string | null): IncognitoAnswers {
  if (!raw) return {};
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
    const out: IncognitoAnswers = {};
    for (const [session, answers] of Object.entries(value as Record<string, unknown>)) {
      if (!/^\d+$/.test(session) || typeof answers !== "object" || answers === null || Array.isArray(answers)) continue;
      const kept: Record<string, boolean> = {};
      for (const [id, correct] of Object.entries(answers as Record<string, unknown>)) {
        if (typeof correct === "boolean") kept[id] = correct;
      }
      out[session] = kept;
    }
    return out;
  } catch {
    return {};
  }
}

/** The stored answers with one more, keeping only the latest sessions. */
export function withIncognitoAnswer(
  all: IncognitoAnswers,
  startedAt: number,
  questionId: string,
  correct: boolean,
): IncognitoAnswers {
  const key = String(startedAt);
  const next: IncognitoAnswers = { ...all, [key]: { ...(all[key] ?? {}), [questionId]: correct } };
  const latest = Object.keys(next)
    .sort((a, b) => Number(b) - Number(a))
    .slice(0, INCOGNITO_SESSIONS_KEPT);
  return Object.fromEntries(latest.map((k) => [k, next[k]]));
}
