import { stringify } from "yaml";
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
  "option_explanations",
  "tags",
  "location",
  "exam",
  "difficulty_estimate",
  "references",
  "author",
  "image",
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
  for (const key of FIELD_ORDER) if (question[key] !== undefined) ordered[key] = question[key];
  const yaml = stringify(ordered, { version: "1.1", lineWidth: 0, blockQuote: "literal" });
  const body = notes.trim() ? `\n${notes.trim()}\n` : "";
  return `---\n${yaml}---\n${body}`;
}
