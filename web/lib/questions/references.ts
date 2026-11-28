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
