import { OPTION_LETTERS, type Question } from "./types";

/**
 * What changed between two versions of a question (39.8), for the history page: each
 * part of the question that differs, with a word-by-word comparison. Pure, so tested
 * without a page.
 */

export type DiffSegment = { kind: "same" | "added" | "removed"; text: string };
export type FieldChange = { label: string; segments: DiffSegment[] };

/** Above this many token pairs, a field is shown as wholly replaced rather than compared word by word. */
const MAX_PAIRS = 2_000_000;

/** Words and the spaces between them, so joining the tokens gives back the text. */
function tokens(text: string): string[] {
  return text.match(/\s+|[^\s]+/g) ?? [];
}

/** Joins neighbouring segments of the same kind. */
function merge(segments: DiffSegment[]): DiffSegment[] {
  const out: DiffSegment[] = [];
  for (const s of segments) {
    if (!s.text) continue;
    const last = out[out.length - 1];
    if (last && last.kind === s.kind) last.text += s.text;
    else out.push({ ...s });
  }
  return out;
}

/** A word-by-word comparison of two texts (longest common subsequence of words). */
export function wordDiff(before: string, after: string): DiffSegment[] {
  if (before === after) return before ? [{ kind: "same", text: before }] : [];
  const a = tokens(before);
  const b = tokens(after);
  if (a.length * b.length > MAX_PAIRS) {
    return merge([
      { kind: "removed", text: before },
      { kind: "added", text: after },
    ]);
  }
  // lcs[i][j]: length of the longest common subsequence of a[i..] and b[j..].
  const lcs = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }
  const out: DiffSegment[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      out.push({ kind: "same", text: a[i] });
      i++;
      j++;
    } else if (lcs[i + 1][j] >= lcs[i][j + 1]) {
      out.push({ kind: "removed", text: a[i++] });
    } else {
      out.push({ kind: "added", text: b[j++] });
    }
  }
  while (i < a.length) out.push({ kind: "removed", text: a[i++] });
  while (j < b.length) out.push({ kind: "added", text: b[j++] });
  return tidy(merge(out));
}

/**
 * Easier to read: a lone space between two changes joins them, and each run of changes
 * reads as the old words then the new ones ("oral prednisolone" -> "IV hydrocortisone",
 * not "oral" -> "IV", " ", "prednisolone" -> "hydrocortisone").
 */
function tidy(segments: DiffSegment[]): DiffSegment[] {
  const out: DiffSegment[] = [];
  let removed = "";
  let added = "";
  const flush = () => {
    if (removed) out.push({ kind: "removed", text: removed });
    if (added) out.push({ kind: "added", text: added });
    removed = "";
    added = "";
  };
  segments.forEach((s, k) => {
    const between =
      s.kind === "same" &&
      /^\s+$/.test(s.text) &&
      (removed || added) &&
      segments[k + 1] !== undefined &&
      segments[k + 1].kind !== "same";
    if (s.kind === "removed") removed += s.text;
    else if (s.kind === "added") added += s.text;
    else if (between) {
      removed += s.text;
      added += s.text;
    } else {
      flush();
      out.push(s);
    }
  });
  flush();
  return out;
}

function referenceText(r: Question["references"][number]): string {
  const parts = [r.title, r.publisher, r.year === undefined ? undefined : String(r.year), r.url].filter(Boolean).join(", ");
  const quoted = r.quote ? `${parts}, quoting “${r.quote}”` : parts;
  return [quoted, ...(r.points ?? []).map((p) => `${p.label}: “${p.text}”`)].join(", ");
}

/** The parts of a question compared, as labelled plain text. Empty parts are left out. */
export function questionParts(q: Partial<Question>): { label: string; text: string }[] {
  const parts: { label: string; text: string }[] = [{ label: "Stem", text: q.stem ?? "" }];
  for (const l of OPTION_LETTERS) parts.push({ label: `Option ${l}`, text: q.options?.[l] ?? "" });
  parts.push({ label: "Correct answer", text: q.answer ?? "" });
  parts.push({ label: "Explanation", text: q.explanation ?? "" });
  for (const l of OPTION_LETTERS) parts.push({ label: `Why ${l} is right or wrong`, text: q.option_explanations?.[l] ?? "" });
  parts.push({ label: "Tags", text: (q.tags ?? []).join(", ") });
  (q.references ?? []).forEach((r, i) => parts.push({ label: `Reference ${i + 1}`, text: referenceText(r) }));
  parts.push({ label: "Difficulty estimate", text: q.difficulty_estimate === undefined ? "" : String(q.difficulty_estimate) });
  parts.push({ label: "Location", text: q.location ?? "" });
  parts.push({ label: "Exam", text: q.exam ?? "" });
  parts.push({ label: "Credited to", text: q.author ?? "" });
  parts.push({ label: "Image", text: q.image ? q.image.url : "" });
  return parts;
}

/** Every part that differs between two versions, with its word-by-word comparison. */
export function versionChanges(before: Partial<Question>, after: Partial<Question>): FieldChange[] {
  const old = new Map(questionParts(before).map((p) => [p.label, p.text]));
  const now = new Map(questionParts(after).map((p) => [p.label, p.text]));
  const labels = [...new Set([...old.keys(), ...now.keys()])];
  return labels.flatMap((label) => {
    const a = old.get(label) ?? "";
    const b = now.get(label) ?? "";
    return a === b ? [] : [{ label, segments: wordDiff(a, b) }];
  });
}
