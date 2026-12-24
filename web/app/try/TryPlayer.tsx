"use client";

import Link from "next/link";
import { useState } from "react";
import { QuestionPlayer } from "@/app/questions/[id]/QuestionPlayer";
import type { OptionLetter } from "@/lib/questions/types";
import { nextTryHref, type TryState } from "@/lib/try/session";

/** One "Try 10" question (26.2): the player in trial mode, then the link onwards with the score. */
export function TryPlayer({
  questionId,
  options,
  state,
}: {
  questionId: string;
  options: [OptionLetter, string][];
  state: TryState;
}) {
  const [answer, setAnswer] = useState<{ correct: boolean; chosen: OptionLetter } | null>(null);
  const last = state.index === state.ids.length - 1;
  return (
    <>
      <QuestionPlayer key={questionId} questionId={questionId} options={options} trial
        onAnswered={(correct, chosen) => setAnswer({ correct, chosen })}
      />
      {answer !== null && (
        <p className="row spread">
          <span />
          <Link href={nextTryHref(state, answer.correct, answer.chosen)} className="button" data-shortcut-next>
            {last ? "See your score →" : "Next question →"}
          </Link>
        </p>
      )}
    </>
  );
}
