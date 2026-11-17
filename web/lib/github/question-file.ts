import { parseDocument, stringify } from "yaml";
import { splitFrontMatter } from "@/lib/questions/parse";
import type { Question } from "@/lib/questions/types";

/** Field order used in question files (matches questions/_template.md and the spec). */
const FIELD_ORDER: (keyof Question)[] = [
  "id",
  "format_version",
  "status",
  "stem",
  "options",
  "answer",
  "explanation",
  "tags",
  "location",
  "exam",
  "difficulty_estimate",
  "references",
  "author",
  "original_work",
  "last_reviewed",
];

/**
 * Writes a question as a Markdown file with YAML front matter, the same shape as
 * the files in questions/. YAML 1.1 rules are used when writing, so text like
 * "No" or "on" is quoted and reads back as text in the Python validator (PyYAML).
 */
export function questionToFile(question: Question, notes = ""): string {
  const ordered: Record<string, unknown> = {};
  for (const key of FIELD_ORDER) ordered[key] = question[key];
  const yaml = stringify(ordered, { version: "1.1", lineWidth: 0, blockQuote: "literal" });
  const body = notes.trim() ? `\n${notes.trim()}\n` : "";
  return `---\n${yaml}---\n${body}`;
}

/**
 * Marks a question file as clinically reviewed on `date` (YYYY-MM-DD): sets
 * `status: reviewed` and `last_reviewed`, leaving every other line, comment and
 * the reviewer-notes body exactly as they were.
 */
export function markReviewedInFile(text: string, date: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`Invalid date: ${date}`);
  const parts = splitFrontMatter(text);
  if (!parts) throw new Error("The file has no front matter");
  const doc = parseDocument(parts.frontMatter, { version: "1.1" });
  doc.set("status", "reviewed");
  doc.set("last_reviewed", date);
  const yaml = doc.toString({ lineWidth: 0 });
  const rest = text.slice(text.indexOf(parts.frontMatter) + parts.frontMatter.length);
  return `---\n${yaml}${rest.replace(/^\r?\n/, "")}`;
}
