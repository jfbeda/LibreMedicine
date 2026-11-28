"use client";

import { useId, useRef, useState } from "react";
import {
  isAutoTag,
  MAX_TAGS,
  normaliseTag,
  resolveTag,
  suggestTags,
  type TagCount,
  type TagSynonym,
} from "@/lib/questions/tags";

/**
 * The editor's Tags field (task 20.1): type to add tags, with suggestions from tags
 * already in the bank (most used first, with counts), or create a new one. Chosen
 * tags show as removable chips. Follows the ARIA combobox pattern (list autocomplete):
 * arrow keys move through suggestions, Enter or a comma adds, Escape closes,
 * Backspace in an empty box removes the last tag. Changes are announced politely.
 */
export function TagInput({
  value,
  onChange,
  counts,
  synonyms = [],
  descriptions = {},
}: {
  value: string[];
  onChange: (tags: string[]) => void;
  /** Tag counts from the bank, most used first. */
  counts: TagCount[];
  /** Merged tags (20.6): typing a synonym adds its main tag. */
  synonyms?: TagSynonym[];
  /** Tag descriptions (20.7), shown under each suggestion. */
  descriptions?: Record<string, string>;
}) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [announcement, setAnnouncement] = useState("");

  const full = value.length >= MAX_TAGS;
  const typed = normaliseTag(text);
  const known = new Map(counts.map((c) => [c.tag, c.count]));
  const matches = suggestTags(counts, text, value, 8, synonyms);
  // Offer to create the typed tag when it's new (not in the bank, not chosen, not a merged synonym).
  const isSynonym = synonyms.some((s) => s.from === typed);
  const options: { tag: string; count: number | null; via?: string }[] = [
    ...matches.map((m) => ({ tag: m.tag, count: m.count as number | null, via: m.via })),
    ...(typed && !known.has(typed) && !isSynonym && !value.includes(typed) && !isAutoTag(typed)
      ? [{ tag: typed, count: null }]
      : []),
  ];
  const showList = open && !full && options.length > 0;
  const listId = `${id}-list`;
  const optionId = (i: number) => `${id}-option-${i}`;

  function add(raw: string) {
    const tag = resolveTag(normaliseTag(raw), synonyms);
    setText("");
    setActive(-1);
    if (!tag) return;
    if (isAutoTag(tag)) {
      setAnnouncement(`${tag} is added automatically when a question has no reference.`);
      return;
    }
    if (value.includes(tag)) {
      setAnnouncement(`${tag} is already added.`);
      return;
    }
    if (full) {
      setAnnouncement(`You already have ${MAX_TAGS} tags. Remove one to add another.`);
      return;
    }
    onChange([...value, tag]);
    setAnnouncement(`Added tag ${tag}. ${value.length + 1} of ${MAX_TAGS} tags.`);
  }

  function remove(tag: string) {
    onChange(value.filter((t) => t !== tag));
    setAnnouncement(`Removed tag ${tag}. ${value.length - 1} of ${MAX_TAGS} tags.`);
    inputRef.current?.focus();
  }

  return (
    <div className="tag-input">
      <p className="muted small" id={`${id}-help`}>
        Add 1 to {MAX_TAGS} tags, such as the specialty and the condition. Type a tag, then press Enter or a comma.
        Choose a suggestion (most used first) or create a new tag.
      </p>
      {value.length > 0 && (
        <ul className="tag-chips" aria-label="Chosen tags">
          {value.map((tag) => (
            <li key={tag} className="tag-chip">
              <span>{tag}</span>
              <button type="button" onClick={() => remove(tag)} aria-label={`Remove tag ${tag}`}>
                <span aria-hidden="true">×</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <label className="tag-label" htmlFor={`${id}-input`}>
        Add a tag
      </label>
      <div className="tag-combobox">
        <input
          ref={inputRef}
          id={`${id}-input`}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showList}
          aria-controls={listId}
          aria-activedescendant={showList && active >= 0 ? optionId(active) : undefined}
          aria-describedby={`${id}-help${full ? ` ${id}-full` : ""}`}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="enter"
          value={text}
          onChange={(e) => {
            const next = e.target.value;
            // Phones often don't report the comma key, so split on commas here too.
            if (next.includes(",")) {
              const parts = next.split(",");
              const rest = parts.pop() ?? "";
              let tags = value;
              for (const p of parts) {
                const tag = resolveTag(normaliseTag(p), synonyms);
                if (tag && !isAutoTag(tag) && !tags.includes(tag) && tags.length < MAX_TAGS) tags = [...tags, tag];
              }
              if (tags !== value) {
                onChange(tags);
                setAnnouncement(`Tags: ${tags.join(", ")}. ${tags.length} of ${MAX_TAGS}.`);
              }
              setText(rest);
            } else {
              setText(next);
            }
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => text && setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setOpen(true);
              setActive((a) => (options.length === 0 ? -1 : (a + 1) % options.length));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setOpen(true);
              setActive((a) => (options.length === 0 ? -1 : a <= 0 ? options.length - 1 : a - 1));
            } else if (e.key === "Enter") {
              // Enter adds a tag here; it never submits the whole form.
              e.preventDefault();
              if (showList && active >= 0) add(options[active].tag);
              else if (text.trim()) add(text);
            } else if (e.key === ",") {
              e.preventDefault();
              add(text);
            } else if (e.key === "Escape") {
              if (showList) {
                e.preventDefault();
                setOpen(false);
                setActive(-1);
              }
            } else if (e.key === "Backspace" && text === "" && value.length > 0) {
              remove(value[value.length - 1]);
            }
          }}
        />
        {showList && (
          <ul id={listId} role="listbox" aria-label="Tag suggestions" className="tag-suggestions">
            {options.map((o, i) => (
              <li
                key={o.tag}
                id={optionId(i)}
                role="option"
                aria-selected={i === active}
                className={i === active ? "active" : undefined}
                // Keep focus in the box, so the click doesn't close the list first.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => add(o.tag)}
              >
                {o.count === null ? (
                  <span>
                    Create new tag <strong>{o.tag}</strong>
                  </span>
                ) : (
                  <>
                    <span>
                      {o.tag}
                      {o.via && <span className="muted small"> (for {o.via})</span>}
                      {descriptions[o.tag] && (
                        <span className="tag-suggestion-description muted small">{descriptions[o.tag]}</span>
                      )}
                    </span>
                    <span className="muted small">
                      {o.count} {o.count === 1 ? "question" : "questions"}
                    </span>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      {full && (
        <p className="muted small" id={`${id}-full`}>
          That&apos;s the most tags allowed. Remove one to add another.
        </p>
      )}
      <p className="visually-hidden" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
