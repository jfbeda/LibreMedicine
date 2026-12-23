"use client";

import { useId, useState } from "react";
import { parseBibtex, type BibReference } from "@/lib/questions/bibtex";
import { MAX_REFERENCES } from "@/lib/submissions/build";

/**
 * "Advanced: paste BibTeX" under the references (41.6). Reads the pasted entries and hands
 * them to the form, which fills empty reference boxes first. Says what was added and lists
 * anything it couldn't use, so nothing disappears unnoticed.
 */
export function BibtexPaste({
  onImport,
}: {
  onImport: (found: BibReference[]) => { added: number; leftOver: number };
}) {
  const [text, setText] = useState("");
  const [messages, setMessages] = useState<string[]>([]);
  const helpId = useId();

  const read = () => {
    const { references, problems } = parseBibtex(text);
    const { added, leftOver } = references.length > 0 ? onImport(references) : { added: 0, leftOver: 0 };
    const notes = [
      ...(added > 0 ? [`Added ${added} reference${added === 1 ? "" : "s"}. Check them in the boxes above.`] : []),
      ...(leftOver > 0 ? [`${leftOver} more didn't fit: a question can have up to ${MAX_REFERENCES} references.`] : []),
      ...problems,
    ];
    setMessages(notes);
    if (added > 0 && leftOver === 0 && problems.length === 0) setText("");
  };

  return (
    <details className="bibtex-paste">
      <summary>Advanced: paste BibTeX</summary>
      <div className="stack">
        <label className="field">
          <span>BibTeX entries</span>
          <textarea
            rows={6}
            value={text}
            onChange={(e) => setText(e.target.value)}
            spellCheck={false}
            aria-describedby={helpId}
          />
        </label>
        <p className="muted small" id={helpId}>
          Paste one or more entries, for example from a reference manager or Google Scholar&apos;s &ldquo;Cite&rdquo;
          button. The title, publisher (or journal), year and link (or DOI) fill the boxes above; authors and pages
          aren&apos;t used.
        </p>
        <p>
          <button type="button" className="button button-secondary" onClick={read} disabled={!text.trim()}>
            Fill in references
          </button>
        </p>
        <div role="status">
          {messages.length > 0 && (
            <ul className="small">
              {messages.map((m, i) => (
                <li key={i}>{m}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </details>
  );
}
