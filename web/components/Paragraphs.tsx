import { Fragment } from "react";
import { CITATION_NEEDED_LABEL, splitCitations } from "@/lib/questions/citations";
import { findPoint, pointId } from "@/lib/questions/references";
import type { Reference } from "@/lib/questions/types";

/**
 * Renders plain text from a question file: blank lines separate paragraphs, and a
 * single line break stays a line break, so lists of observations or bullet points
 * keep their lines (46.1).
 * With `optionLines`, a line starting "A:" to "E:" or "Answer A" to "Answer E"
 * also starts a new paragraph, so each option's explanation shows on its own.
 * With `references` (explanations only, 26.6), \cite{1} and \cite{1,3} show as
 * "[1]" and "[1, 3]", each number linking to that reference in the list below, and
 * \cite[p. 3]{1} as "[1, p. 3]", and \cite{?} as "[citation needed]" (41.4). When the note
 * names one of the reference's points, \cite[1.3.4]{1}, the note links to that point (47.1).
 */
export function Paragraphs({
  text,
  optionLines = false,
  references,
}: {
  text: string;
  optionLines?: boolean;
  references?: Reference[];
}) {
  const prepared = optionLines ? text.replace(/\n(\s*(?:[A-E]:|Answer [A-E]\b))/g, "\n\n$1") : text;
  const paragraphs = prepared
    .split(/\n\s*\n/)
    .map((p) =>
      p
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
    )
    .filter((lines) => lines.length > 0);
  return (
    <>
      {paragraphs.map((lines, i) => (
        <p key={i}>
          {lines.map((line, j) => (
            <Fragment key={j}>
              {j > 0 && <br />}
              {references === undefined ? line : <CitedText text={line} references={references} />}
            </Fragment>
          ))}
        </p>
      ))}
    </>
  );
}

/**
 * Text with its citations as bracketed links: "[1, 3]" or "[1, p. 3]", each number named
 * "Reference 1" and so on, and a note naming a point linked to it: "[1, 1.3.4]" (47.1).
 */
function CitedText({ text, references }: { text: string; references: Reference[] }) {
  const referenceCount = references.length;
  return (
    <>
      {splitCitations(text).map((part, i) =>
        part.kind === "text" ? (
          <Fragment key={i}>{part.text}</Fragment>
        ) : part.kind === "needed" ? (
          <span key={i} className="cite cite-needed">
            {CITATION_NEEDED_LABEL}
          </span>
        ) : (
          <span key={i} className="cite">
            [
            {part.numbers.map((n, j) => (
              <Fragment key={j}>
                {j > 0 && ", "}
                {n >= 1 && n <= referenceCount ? (
                  <a href={`#reference-${n}`} aria-label={`Reference ${n}`}>
                    {n}
                  </a>
                ) : (
                  n
                )}
              </Fragment>
            ))}
            {part.note && <NoteText numbers={part.numbers} note={part.note} references={references} />}
            ]
          </span>
        ),
      )}
    </>
  );
}

/** ", 1.3.4" after a citation's numbers: a link when the note names one of the cited references' points (47.1). */
function NoteText({ numbers, note, references }: { numbers: number[]; note: string; references: Reference[] }) {
  const point = findPoint(references, numbers, note);
  return (
    <>
      {", "}
      {point ? (
        <a
          href={`#${pointId(point.referenceNumber, point.index)}`}
          aria-label={`Reference ${point.referenceNumber}, point ${note}`}
        >
          {note}
        </a>
      ) : (
        note
      )}
    </>
  );
}
