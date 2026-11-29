"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import type { AnsweredRow } from "@/lib/questions/most-answered";
import { tagLabel } from "@/lib/questions/tags";

export const PAGE_SIZE = 50;

/** The Questions page's list (24.10): the first 50, then "Show more" 50 at a time. */
export function MostAnsweredList({ rows }: { rows: AnsweredRow[] }) {
  const [shown, setShown] = useState(PAGE_SIZE);
  const listRef = useRef<HTMLUListElement>(null);
  const visible = rows.slice(0, shown);
  const left = rows.length - shown;

  return (
    <>
      <ul className="question-list answered-list" ref={listRef}>
        {visible.map((row) => (
          <li key={row.id}>
            <Link href={`/questions/${row.id}`} className="card card-link">
              <span className="one-line">{row.preview}</span>
              <span className="muted small">
                {row.tags.map(tagLabel).join(" · ")}
                {row.people !== null && (
                  <>
                    {row.tags.length > 0 && " · "}
                    {row.people === 0 ? "Not answered yet" : `${row.people} ${row.people === 1 ? "person" : "people"} answered`}
                  </>
                )}
              </span>
              {/* You've answered it before (25.3): a word, with a decorative tick. */}
              {row.answered && (
                <span className="answered-cue small">
                  <span aria-hidden="true">✓ </span>Answered
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
      {left > 0 && (
        <p>
          <button
            type="button"
            className="button button-secondary"
            onClick={() => {
              const first = shown;
              setShown(shown + PAGE_SIZE);
              // Keyboard and screen reader users carry on from the first new question.
              requestAnimationFrame(() =>
                listRef.current?.querySelectorAll<HTMLAnchorElement>("li > a")[first]?.focus(),
              );
            }}
          >
            Show {Math.min(left, PAGE_SIZE)} more
          </button>
        </p>
      )}
    </>
  );
}
