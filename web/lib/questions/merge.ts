import type { ValidateFunction } from "ajv";
import type { Question } from "./types";

/** A row from bank_questions as the app reads it. */
export type BankRow = { id: string; content: unknown; hidden: boolean; version: number; source: "site" | "file" };

export type MergedBank = {
  /** Every visible question, sorted by id. */
  questions: Question[];
  /** Ids written or edited on the site, with their current version. */
  edited: Map<string, number>;
  /** Ids hidden by an admin (left out of `questions`). */
  hidden: Set<string>;
  /** Database rows skipped because their content failed the schema. */
  invalid: string[];
};

/**
 * Merges the question files with the database rows. A database row replaces the
 * file with the same id (that's how seed questions get edited); hidden rows remove
 * the question entirely; rows that fail the schema are skipped and reported, so
 * malformed content can never reach a page.
 */
export function mergeBank(files: Question[], rows: BankRow[], validate: ValidateFunction): MergedBank {
  const byId = new Map(files.map((q) => [q.id, q]));
  const edited = new Map<string, number>();
  const hidden = new Set<string>();
  const invalid: string[] = [];

  for (const row of rows) {
    if (row.hidden) {
      hidden.add(row.id);
      byId.delete(row.id);
      continue;
    }
    const content = row.content as Question;
    if (!validate(content) || content.id !== row.id || content.options[content.answer] === undefined) {
      invalid.push(row.id);
      continue;
    }
    byId.set(row.id, content);
    edited.set(row.id, row.version);
  }

  return {
    questions: [...byId.values()].sort((a, b) => a.id.localeCompare(b.id)),
    edited,
    hidden,
    invalid,
  };
}
