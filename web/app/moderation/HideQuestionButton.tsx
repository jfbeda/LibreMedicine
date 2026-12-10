"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setQuestionHidden, type ModerationResult } from "./actions";

/**
 * "Hide question" (or "Show again") for admins (39.7). Hiding takes the question out of
 * practice, lists and its own page, keeping everything else; it's undone from the
 * Moderation page's "Hidden" list.
 */
export function HideQuestionButton({
  questionId,
  hide,
  label,
  goToModeration = false,
}: {
  questionId: string;
  /** True for "Hide", false for "Show again". */
  hide: boolean;
  label?: string;
  /** On the question page: afterwards go to Moderation (the page itself is gone). */
  goToModeration?: boolean;
}) {
  const router = useRouter();
  const [result, setResult] = useState<ModerationResult | null>(null);
  const [pending, startTransition] = useTransition();

  if (result?.ok) {
    return (
      <span className="small" role="status">
        {result.message}
      </span>
    );
  }

  return (
    <span className="row small">
      <button
        type="button"
        className="button button-secondary"
        disabled={pending}
        onClick={() => {
          if (hide && !window.confirm("Hide this question? It will leave practice and every list until shown again.")) return;
          startTransition(async () => {
            const r = await setQuestionHidden(questionId, hide);
            setResult(r);
            if (r.ok && goToModeration) router.push("/moderation#hidden");
          });
        }}
      >
        {pending ? (hide ? "Hiding…" : "Showing…") : (label ?? (hide ? "Hide question" : "Show again"))}
      </button>
      {result && !result.ok && <span role="alert">{result.error}</span>}
    </span>
  );
}
