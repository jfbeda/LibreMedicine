"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import type { SortKey, SortedRow } from "@/lib/questions/sort";
import { tagLabel } from "@/lib/questions/tags";

export const PAGE_SIZE = 50;

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/London" });

/** What the list is sorted by, for each row (37.4): its rating, difficulty or date. Null when the row line has it already. */
function sortDetail(row: SortedRow, sort: SortKey): string | null {
  switch (sort) {
    case "rating-desc":
    case "rating-asc":
      return row.rating
        ? `${row.rating.meanStars.toFixed(1)} stars from ${row.rating.count} ${row.rating.count === 1 ? "rating" : "ratings"}`
        : "Not rated yet";
    case "difficulty-desc":
    case "difficulty-asc":
      return row.difficulty === null ? null : `Difficulty ${row.difficulty} of 5`;
    case "newest":
    case "oldest":
      return row.createdAt ? `Added ${day.format(new Date(row.createdAt))}` : null;
    case "edited":
      return row.updatedAt ? `Last changed ${day.format(new Date(row.updatedAt))}` : null;
    default:
      return null;
  }
}

/** The Questions page's list (24.10): the first 50, then "Show more" 50 at a time. */
export function MostAnsweredList({ rows, sort }: { rows: SortedRow[]; sort: SortKey }) {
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
                {sortDetail(row, sort) && ` · ${sortDetail(row, sort)}`}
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
