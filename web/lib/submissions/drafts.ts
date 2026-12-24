/**
 * Drafts of new questions (41.7): the editor's form, saved for its writer to finish later.
 * Pure, so it's tested without a database. A draft is stored as sent by the browser, so it
 * is read back defensively: anything of the wrong type becomes empty rather than breaking
 * the editor.
 */
import { newImageInput, type ImageInput } from "@/lib/images/credit";
import { OPTION_LETTERS, type OptionLetter } from "@/lib/questions/types";
import { MAX_POINTS, MAX_REFERENCES, type SubmissionInput } from "./build";

/** The most drafts one person can keep (the database enforces the same number, 0036). */
export const MAX_DRAFTS = 50;

export type DraftSummary = { id: string; title: string; updatedAt: string };

const str = (v: unknown, max = 20000): string => (typeof v === "string" ? v.slice(0, max) : "");
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function letters(v: unknown): Partial<Record<OptionLetter, string>> {
  const o = isObject(v) ? v : {};
  return Object.fromEntries(OPTION_LETTERS.map((l) => [l, str(o[l])]));
}

function image(v: unknown): ImageInput | null {
  if (!isObject(v) || typeof v.url !== "string" || !v.url) return null;
  const base = newImageInput(v.url);
  const source = v.source === "own-work" || v.source === "external" ? v.source : "";
  return {
    ...base,
    source,
    author: str(v.author, 500),
    licence: str(v.licence, 100),
    sourceUrl: str(v.sourceUrl, 2000),
    title: str(v.title, 500),
    changes: str(v.changes, 1000),
    ownWorkConfirmed: v.ownWorkConfirmed === true,
    privacyConfirmed: v.privacyConfirmed === true,
  };
}

/**
 * What's saved for a draft: the form as the writer left it, without the parts the server
 * decides on submitting (the credited name) and without the "my own work" confirmation,
 * which is given again when submitting.
 */
export function draftContent(input: SubmissionInput): SubmissionInput {
  return { ...parseDraft(input), originalWork: false };
}

/** A stored draft as editor input (bad or missing parts become empty). */
export function parseDraft(raw: unknown): SubmissionInput {
  const d = isObject(raw) ? raw : {};
  const refs = Array.isArray(d.references) ? d.references.slice(0, MAX_REFERENCES) : [];
  const references = refs.filter(isObject).map((r) => ({
    title: str(r.title, 1000),
    publisher: str(r.publisher, 500),
    year: str(r.year, 10),
    url: str(r.url, 2000),
    quote: str(r.quote, 1000),
    points: (Array.isArray(r.points) ? r.points.slice(0, MAX_POINTS) : [])
      .filter(isObject)
      .map((p) => ({ label: str(p.label, 100), text: str(p.text, 2000) })),
  }));
  return {
    tags: Array.isArray(d.tags) ? d.tags.filter((t): t is string => typeof t === "string").slice(0, 10) : [],
    stem: str(d.stem),
    options: letters(d.options),
    answer: OPTION_LETTERS.includes(d.answer as OptionLetter) ? (d.answer as OptionLetter) : "",
    explanation: str(d.explanation),
    optionExplanations: letters(d.optionExplanations),
    location: str(d.location, 10),
    exam: str(d.exam, 40),
    references:
      references.length > 0 ? references : [{ title: "", publisher: "", year: "", url: "", quote: "", points: [] }],
    needsReference: d.needsReference === true,
    image: image(d.image),
    credit: d.credit === "username" ? "username" : "anonymous",
    author: "",
    originalWork: d.originalWork === true,
  };
}

/** True when nothing has been written yet, so there's nothing worth saving. */
export function isEmptyDraft(input: SubmissionInput): boolean {
  const texts = [
    input.stem,
    input.explanation,
    ...Object.values(input.options),
    ...Object.values(input.optionExplanations ?? {}),
    ...input.references.flatMap((r) => [
      r.title,
      r.publisher,
      r.year,
      r.url,
      r.quote ?? "",
      ...(r.points ?? []).flatMap((p) => [p.label, p.text]),
    ]),
  ];
  return input.tags.length === 0 && !input.image && texts.every((t) => !(t ?? "").trim());
}

/** A short name for a draft in lists: the start of its question, or "Untitled draft". */
export function draftTitle(raw: unknown, max = 100): string {
  const stem = str(isObject(raw) ? raw.stem : "").replace(/\s+/g, " ").trim();
  if (!stem) return "Untitled draft";
  return stem.length <= max ? stem : `${stem.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

/** A draft id from the address (?draft=…): a UUID, or null. */
export function parseDraftId(value: string | undefined | null): string | null {
  return value && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value) ? value.toLowerCase() : null;
}
