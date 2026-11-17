"use client";

import Link from "next/link";
import { ReviewBadge } from "@/components/ReviewBadge";
import { setShowDrafts, useShowDrafts } from "@/lib/questions/show-drafts";

export type QuestionListItem = {
  id: string;
  reviewed: boolean;
  difficulty: number;
  preview: string;
};

/** The questions in a topic. Unreviewed drafts are hidden until the user opts in (D4). */
export function QuestionList({ tag, items }: { tag: string; items: QuestionListItem[] }) {
  const showDrafts = useShowDrafts();
  const visible = showDrafts ? items : items.filter((item) => item.reviewed);
  const hiddenCount = items.length - visible.length;

  return (
    <div className="stack">
      <label className="checkbox">
        <input type="checkbox" checked={showDrafts} onChange={(e) => setShowDrafts(e.target.checked)} />
        <span>
          Include unreviewed drafts
          <span className="muted small"> (not yet checked by a clinician)</span>
        </span>
      </label>

      {hiddenCount > 0 && (
        <p className="muted" role="status">
          {visible.length === 0 ? "No reviewed questions in this topic yet. " : ""}
          {hiddenCount} unreviewed {hiddenCount === 1 ? "draft is" : "drafts are"} hidden. Tick the box above to see{" "}
          {hiddenCount === 1 ? "it" : "them"}.
        </p>
      )}

      <ul className="question-list">
        {visible.map((item) => (
          <li key={item.id}>
            <Link href={`/questions/${item.id}?topic=${tag}`} className="card card-link">
              <span className="row spread small">
                <ReviewBadge reviewed={item.reviewed} />
                <span className="muted">Difficulty {item.difficulty} of 5</span>
              </span>
              <span>{item.preview}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
