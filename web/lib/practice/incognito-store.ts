import { INCOGNITO_KEY, parseIncognito, withIncognitoAnswer } from "./incognito";

/** Remembers an incognito answer in this browser only (39.4). Never throws. */
export function rememberIncognitoAnswer(startedAt: number, questionId: string, correct: boolean): void {
  try {
    const all = parseIncognito(window.localStorage.getItem(INCOGNITO_KEY));
    window.localStorage.setItem(INCOGNITO_KEY, JSON.stringify(withIncognitoAnswer(all, startedAt, questionId, correct)));
  } catch {
    // Storage full or blocked: the results page will show it as not answered.
  }
}

/** The stored text as it is (a stable value for useSyncExternalStore); null if blocked or empty. */
export function readIncognitoRaw(): string | null {
  try {
    return window.localStorage.getItem(INCOGNITO_KEY);
  } catch {
    return null;
  }
}

/** Other tabs' changes; this tab's own answers happen on other pages, so nothing else to listen for. */
export function subscribeIncognito(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

/** The incognito answers for one session (question id -> right or wrong), from the stored text. */
export function incognitoAnswersFor(raw: string | null, startedAt: number): Record<string, boolean> {
  return parseIncognito(raw)[String(startedAt)] ?? {};
}
