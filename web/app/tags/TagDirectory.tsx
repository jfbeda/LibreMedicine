"use client";

import Link from "next/link";
import { useState } from "react";
import { filterTags, isAutoTag } from "@/lib/questions/tags";
import { FollowButton } from "./FollowButton";

type Row = { tag: string; label: string; count: number; description?: string };

/**
 * The tag list with a filter box. Every tag links to its questions. With `follows`
 * (the signed-in user's followed tags, task 20.8), each card also has a Follow toggle.
 */
export function TagDirectory({ tags, follows }: { tags: Row[]; follows?: string[] }) {
  const [query, setQuery] = useState("");
  const shown = filterTags(tags, query);

  return (
    <div className="stack">
      <label className="field tag-filter">
        <span>Filter tags</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g. asthma"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby="tag-filter-status"
        />
      </label>
      <p id="tag-filter-status" className="muted small" role="status">
        {query.trim()
          ? `${shown.length} of ${tags.length} ${tags.length === 1 ? "tag" : "tags"} match.`
          : `${tags.length} ${tags.length === 1 ? "tag" : "tags"}.`}
      </p>
      {shown.length > 0 ? (
        <ul className="tag-directory">
          {shown.map((t) => (
            <li key={t.tag} className="tag-card">
              <Link href={`/topics/${t.tag}`} className="card card-link">
                <span className="card-title">{t.label}</span>
                <span className="muted small">
                  <code>{t.tag}</code> · {t.count} {t.count === 1 ? "question" : "questions"}
                </span>
                {t.description && <span className="small tag-card-description">{t.description}</span>}
              </Link>
              {follows && !isAutoTag(t.tag) && <FollowButton tag={t.tag} initial={follows.includes(t.tag)} />}
            </li>
          ))}
        </ul>
      ) : (
        <p>No tags match. Try a shorter word.</p>
      )}
    </div>
  );
}
