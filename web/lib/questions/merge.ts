import type { ValidateFunction } from "ajv";
import type { Question } from "./types";

/** A row from bank_questions as the app reads it. */
export type BankRow = { id: string; content: unknown; hidden: boolean; version: number; source: "site" | "file" };

export type MergedBank = {
  /** Every visible question, sorted by id. */
  questions: Question[];
  /** Ids written or edited on the site, with their current version. */
  edited: Map<string, number>;
  /**
   * Every database row's current version, including skipped (invalid) rows, so an edit
   * can say which version it started from (22.1). Questions not here are version 0.
   */
  versions: Map<string, number>;
  /** Ids hidden by an admin (left out of `questions`). */
  hidden: Set<string>;
  /** Questions deleted by an admin (24.8), as they were; left out of `questions`, kept for undoing. */
  deleted: Question[];
  /** Every deleted id, including ones whose question no longer exists (for example a removed file). */
  deletedIds: ReadonlySet<string>;
  /** Database rows skipped because their content failed the schema. */
  invalid: string[];
};

/**
 * The question if it passes the schema. A site question saved before image credits
 * existed (task 21.3) has an image with only a url and alt: if everything else is
 * valid, it's kept, with the image marked "credit missing" so the page can ask
 * editors to add the credit. Returns null if the content is invalid.
 */
export function withLegacyImage(content: Question, validate: ValidateFunction): Question | null {
  // (A plain boolean check: ajv's type guard would narrow `content` to never below.)
  const isValid = (data: unknown): boolean => Boolean(validate(data));
  if (isValid(content)) return content;
  const image = content?.image as { url?: unknown; alt?: unknown; source?: unknown } | undefined;
  if (!image || image.source !== undefined || typeof image.url !== "string") return null;
  // Only a url, and perhaps the old description (alt is optional since task 24.4).
  const keys = Object.keys(image).filter((k) => k !== "alt");
  if (!/^https:\/\/\S+$/.test(image.url) || keys.length !== 1) return null;
  if (image.alt !== undefined && typeof image.alt !== "string") return null;
  const withoutImage = { ...content };
  delete withoutImage.image;
  if (!isValid(withoutImage)) return null;
  return { ...withoutImage, image: { url: image.url, credit_missing: true } };
}

/**
 * Merges the question files with the database rows. A database row replaces the
 * file with the same id (that's how seed questions get edited); hidden rows remove
 * the question entirely; rows that fail the schema are skipped and reported, so
 * malformed content can never reach a page. Deleted ids (24.8) are left out too, file
 * or site question alike.
 */
export function mergeBank(
  files: Question[],
  rows: BankRow[],
  validate: ValidateFunction,
  deletedIds: ReadonlySet<string> = new Set(),
): MergedBank {
  const byId = new Map(files.map((q) => [q.id, q]));
  const edited = new Map<string, number>();
  const hidden = new Set<string>();
  const invalid: string[] = [];
  const versions = new Map<string, number>();

  for (const row of rows) {
    versions.set(row.id, row.version);
    if (row.hidden) {
      hidden.add(row.id);
      byId.delete(row.id);
      continue;
    }
    const content = withLegacyImage(row.content as Question, validate);
    if (!content || content.id !== row.id || content.options[content.answer] === undefined) {
      invalid.push(row.id);
      continue;
    }
    byId.set(row.id, content);
    edited.set(row.id, row.version);
  }

  const deleted: Question[] = [];
  for (const id of deletedIds) {
    const q = byId.get(id);
    if (!q) continue;
    deleted.push(q);
    byId.delete(id);
  }

  return {
    questions: [...byId.values()].sort((a, b) => a.id.localeCompare(b.id)),
    edited,
    versions,
    hidden,
    deleted: deleted.sort((a, b) => a.id.localeCompare(b.id)),
    deletedIds,
    invalid,
  };
}
