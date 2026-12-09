/**
 * Citations in explanation text (26.6): `\cite{1}` points at reference 1 in the
 * question's numbered reference list, `\cite{1,3}` at references 1 and 3. On screen
 * they read "[1]" and "[1, 3]", each number a link to its reference. As in LaTeX, an
 * optional note such as a page goes in square brackets: `\cite[p. 3]{1}` reads "[1, p. 3]"
 * (37.2). Works alongside the \correct / \answerX placeholders (placeholders.ts), which
 * never touch \cite.
 * scripts/validate_questions.py applies the same rules to question files.
 */

/**
 * A well-formed citation: an optional note in square brackets (group 1), then one or
 * more reference numbers, separated by commas (group 2).
 */
const CITE = /\\cite(?:\[([^\]\n]*)\])?\{\s*(\d+(?:\s*,\s*\d+)*)\s*\}/g;

/** Anything that starts like a citation, well-formed or not (to report typos). */
const LOOKS_LIKE_CITE = /\\cite(?![A-Za-z])(?:\[[^\]\n]*\]?)?(?:\{[^}\n]*\}?)?/g;

/** What a removed reference's citations become in the editor: an error until the writer fixes it. */
export const REMOVED_CITE = "\\cite{?}";

/** `note` is the optional text in square brackets, such as "p. 3" (left out when empty). */
export type TextPart = { kind: "text"; text: string } | { kind: "cite"; numbers: number[]; note?: string };

function numbersOf(list: string): number[] {
  return list.split(",").map((n) => Number(n.trim()));
}

/** Splits text into plain text and citations, for rendering. */
export function splitCitations(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let last = 0;
  for (const m of text.matchAll(CITE)) {
    if (m.index > last) parts.push({ kind: "text", text: text.slice(last, m.index) });
    const note = m[1]?.trim();
    parts.push(note ? { kind: "cite", numbers: numbersOf(m[2]), note } : { kind: "cite", numbers: numbersOf(m[2]) });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ kind: "text", text: text.slice(last) });
  return parts;
}

/** A citation as plain text: "[1, 3]", or "[1, p. 3]" with a note. */
export function citationLabel(part: { numbers: number[]; note?: string }): string {
  return `[${[...part.numbers, ...(part.note ? [part.note] : [])].join(", ")}]`;
}

/** Every reference number cited in the text (well-formed citations only), without repeats. */
export function citedNumbers(text: string): number[] {
  return [...new Set(splitCitations(text).flatMap((p) => (p.kind === "cite" ? p.numbers : [])))];
}

/** True if the text has any well-formed citation. */
export function hasCitations(text: string): boolean {
  return splitCitations(text).some((p) => p.kind === "cite");
}

/**
 * Problems with the citations in `text`, given how many references there are.
 * `where` names the box in messages, e.g. "The explanation".
 */
export function citationProblems(text: string, referenceCount: number, where = "The explanation"): string[] {
  const problems = new Set<string>();
  for (const [token] of text.matchAll(LOOKS_LIKE_CITE)) {
    if (token === REMOVED_CITE) {
      problems.add(`${where} cites a reference you removed (${REMOVED_CITE}). Change it to the right number, or delete it.`);
      continue;
    }
    if (!new RegExp(`^${CITE.source}$`).test(token)) {
      problems.add(`${where} has “${token}”, which isn't a citation. Write \\cite{1}, \\cite{1,3} for several, or \\cite[p. 3]{1} to add a page.`);
      continue;
    }
    for (const n of numbersOf(token.slice(token.lastIndexOf("{") + 1, token.lastIndexOf("}")))) {
      if (n < 1 || n > referenceCount) {
        problems.add(
          referenceCount === 0
            ? `${where} cites reference ${n}, but there are no references.`
            : `${where} cites reference ${n}, but there ${referenceCount === 1 ? "is only 1 reference" : `are only ${referenceCount} references`}.`,
        );
      }
    }
  }
  return [...problems];
}

/**
 * Rewrites citation numbers with `mapping` (old number -> new number, or null when the
 * reference is gone). A citation of a removed reference is dropped from a list such as
 * \cite{1,2}; a citation left with no numbers becomes REMOVED_CITE, so it's flagged
 * rather than silently pointing at a different source. Unmapped numbers are kept, and so
 * is a note in square brackets.
 */
export function renumberCitations(text: string, mapping: Map<number, number | null>): string {
  return text.replace(CITE, (_token, note: string | undefined, list: string) => {
    const kept = numbersOf(list).flatMap((n) => {
      const to = mapping.has(n) ? mapping.get(n) : n;
      return to == null ? [] : [to];
    });
    return kept.length ? `\\cite${note === undefined ? "" : `[${note}]`}{${kept.join(",")}}` : REMOVED_CITE;
  });
}

/** The mapping after removing reference `removed` (1-based) from a list of `count`. */
export function removalMapping(removed: number, count: number): Map<number, number | null> {
  const mapping = new Map<number, number | null>();
  for (let n = 1; n <= count; n++) mapping.set(n, n === removed ? null : n > removed ? n - 1 : n);
  return mapping;
}
