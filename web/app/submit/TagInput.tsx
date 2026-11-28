"use client";

import { useId, useRef, useState } from "react";
import { addTag, MAX_TAGS, normaliseTag, suggestTags, type TagCount } from "@/lib/questions/tags";

/**
 * The Tags field (task 20.1): type to add tags, with suggestions from tags
 * already in the bank (most used first, with counts) and the option to create a
 * new one. Chosen tags show as removable chips.
 *
 * Keyboard: type, then Enter or comma to add (the highlighted suggestion, or the
 * text as a new tag); Up/Down move through suggestions; Escape closes them;
 * Backspace in an empty box removes the last tag. It follows the ARIA combobox
 * pattern, and each change is announced in a polite live region.
 */
export function TagInput({
  value,
  onChange,
  suggestions,
  describedBy,
}: {
  value: string[];
  onChange: (tags: string[]) => void;
  /** Tag counts from the bank, for suggestions. */
  suggestions: TagCount[];
  describedBy?: string;
}) {
  const id = useId();
  const inputId = `${id}-input`;
  const listId = `${id}-list`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const typed = normaliseTag(text);
  const matches = suggestTags(text, suggestions, value);
  // Offer to create the typed tag when it isn't already in the bank or chosen.
  const canCreate = typed !== "" && !value.includes(typed) && !suggestions.some((s) => s.tag === typed);
  const options = [...matches.map((m) => ({ ...m, isNew: false })), ...(canCreate ? [{ tag: typed, count: 0, isNew: true }] : [])];
  const full = value.length >= MAX_TAGS;
  const showList = open && !full && options.length > 0;

  function add(raw: string) {
    const result = addTag(value, raw);
    if (result.error) {
      setError(result.error);
      return;
    }
    setError("");
    onChange(result.tags);
    const added = result.tags[result.tags.length - 1];
    setMessage(`Added tag ${added}. ${result.tags.length} of ${MAX_TAGS}.`);
    setText("");
    setActive(-1);
  }

  function remove(tag: string) {
    onChange(value.filter((t) => t !== tag));
    setError("");
    setMessage(`Removed tag ${tag}.`);
    inputRef.current?.focus();
  }

  return (
    <div className="tag-input">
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
      <label className="field" htmlFor={inputId}>
        <span>
          Tags{" "}
          <span className="muted small">
            (1 to {MAX_TAGS}; {value.length} chosen)
          </span>
        </span>
      </label>
      <div className="tag-combobox">
        <input
          ref={inputRef}
          id={inputId}
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
          aria-describedby={describedBy}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={full ? `${MAX_TAGS} tags chosen` : "e.g. paediatrics, asthma"}
          value={text}
          onChange={(e) => {
            const next = e.target.value;
            // A comma adds what was typed before it.
            if (next.includes(",")) {
              const [before] = next.split(",");
              if (before.trim()) add(before);
              else setText("");
              return;
            }
            setText(next);
            setError("");
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setOpen(true);
              setActive((a) => Math.min(a + 1, options.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, -1));
            } else if (e.key === "Enter") {
              // Never submit the whole form from the tag box.
              e.preventDefault();
              if (showList && active >= 0) add(options[active].tag);
              else if (text.trim()) add(text);
            } else if (e.key === "Escape") {
              setOpen(false);
              setActive(-1);
            } else if (e.key === "Backspace" && text === "" && value.length > 0) {
              remove(value[value.length - 1]);
            }
          }}
        />
        {showList && (
          <ul id={listId} role="listbox" className="tag-suggestions" aria-label="Tag suggestions">
            {options.map((o, i) => (
              <li
                key={o.tag}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                className={i === active ? "active" : undefined}
                // mousedown, not click, so the box doesn't lose focus first.
                onMouseDown={(e) => {
                  e.preventDefault();
                  add(o.tag);
                }}
              >
                {o.isNew ? (
                  <span>
                    Create new tag <strong>{o.tag}</strong>
                  </span>
                ) : (
                  <>
                    <span>{o.tag}</span>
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
      {/* Errors (e.g. a duplicate) are shown and announced; additions and removals are announced only. */}
      <p className={error ? "small tag-error" : "visually-hidden"} role="status" aria-live="polite">
        {error || message}
      </p>
    </div>
  );
}
