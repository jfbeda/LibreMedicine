/**
 * Sharing a question (29.4). Pure, so it's tested without a browser; ShareButton uses it.
 *
 * Inside the app, the phone's own share sheet (Capacitor's Share plugin); in a browser
 * that has one, the Web Share API (most phones); otherwise the link is copied.
 * What's shared never includes the answer: only a neutral line and the question's address.
 */
export type ShareMethod = "native" | "web" | "copy";

export function shareMethod(available: { native: boolean; webShare: boolean; clipboard: boolean }): ShareMethod | null {
  if (available.native) return "native";
  if (available.webShare) return "web";
  if (available.clipboard) return "copy";
  return null;
}

export type ShareDetails = { title: string; text: string; url: string };

export function questionShare(origin: string, questionId: string): ShareDetails {
  return {
    title: "A LibreMedicine practice question",
    text: "Try this practice question on LibreMedicine, the free, open medical question bank.",
    url: `${origin.replace(/\/+$/, "")}/questions/${encodeURIComponent(questionId)}`,
  };
}

/**
 * Closing the share sheet without sharing rejects the promise ("AbortError" in browsers,
 * "Share canceled" from Capacitor); that isn't a failure worth telling anyone about.
 */
export function isShareCancelled(error: unknown): boolean {
  if (error instanceof Error && error.name === "AbortError") return true;
  const message = error instanceof Error ? error.message : String(error ?? "");
  return /cancel/i.test(message);
}
