import type { Reference } from "./types";

/**
 * How a reference reads on screen (task 19.3). Title and publisher are optional,
 * so missing parts are left out cleanly: no empty brackets, and the link itself
 * stands in for a missing title.
 */

/** The main text: the title, or the link when there's no title. */
export function referenceLabel(r: Reference): string {
  return r.title?.trim() || r.url?.trim() || "";
}

/** The part in brackets, e.g. "NICE, 2024", "NICE" or "2024"; empty when there's neither. */
export function referenceDetails(r: Reference): string {
  return [r.publisher?.trim(), r.year ? String(r.year) : ""].filter(Boolean).join(", ");
}

/** A point's label compared loosely: "1.3.4", " 1.3.4 " and "Rec  1.3.4" vs "rec 1.3.4" match (47.1). */
export function pointKey(label: string): string {
  return label.trim().replace(/\s+/g, " ").toLowerCase();
}

/** The id of a point in the reference list, so a citation can link to it: "reference-1-point-2". */
export function pointId(referenceNumber: number, pointIndex: number): string {
  return `reference-${referenceNumber}-point-${pointIndex + 1}`;
}

/**
 * The point a citation's note refers to (47.1): \cite[1.3.4]{1} finds the point labelled
 * "1.3.4" under reference 1. With several references, \cite[1.3.4]{1, 2}, the first one
 * that has such a point. Null when none does (a note such as "p. 3" is just text).
 */
export function findPoint(
  references: Reference[],
  numbers: number[],
  note: string | undefined,
): { referenceNumber: number; index: number } | null {
  if (!note?.trim()) return null;
  const key = pointKey(note);
  for (const n of numbers) {
    const index = (references[n - 1]?.points ?? []).findIndex((p) => pointKey(p.label) === key);
    if (index >= 0) return { referenceNumber: n, index };
  }
  return null;
}
