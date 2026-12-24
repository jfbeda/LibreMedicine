/**
 * Edit conflicts (task 22.1). An edit or restore says which version it started from;
 * the database (migration 0019) refuses the save if a newer version exists, so one
 * person's save never silently replaces another's.
 */
import type { SubmissionInput } from "@/lib/submissions/build";
import type { Json } from "@/lib/supabase/database.types";
import { OPTION_LETTERS } from "./types";

/** The SQLSTATE save_question and revert_question raise for an out-of-date save. */
export const EDIT_CONFLICT_CODE = "LM409";

/** PostgREST's code for "no function with these arguments" (a migration hasn't run yet). */
export const NO_SUCH_FUNCTION = "PGRST202";

export const EDIT_CONFLICT_MESSAGE =
  "Someone else saved a change to this question after you opened it, so your changes haven't been saved yet. Everything you typed is still here.";

export function isEditConflict(error: { code?: string | null; message?: string | null } | null | undefined): boolean {
  return error?.code === EDIT_CONFLICT_CODE;
}

/** The version an edit of this question starts from: its database version, or 0 for a file question never saved. */
export function baseVersionOf(versions: Map<string, number>, id: string): number {
  return versions.get(id) ?? 0;
}

type SaveArgs = { p_id: string; p_content: Json; p_summary: string; p_source: "site" | "file" };
export type SaveCall = SaveArgs & { p_minor?: boolean; p_renames?: Json; p_base_version?: number };

/**
 * The save_question calls to try, in order: each one is tried only if the one before
 * failed with NO_SUCH_FUNCTION, so saving keeps working before migrations 0019 (base
 * version) and 0013 (minor edits) have run. Without 0013 a minor edit is saved as a
 * normal one, with "Minor edit" as the summary if it had none.
 */
export function saveCalls(
  save: SaveArgs,
  options: { baseVersion?: number; minor?: boolean; renames?: Json } = {},
): SaveCall[] {
  const minorArgs = options.minor ? { p_minor: true, p_renames: options.renames ?? [] } : {};
  const calls: SaveCall[] = [];
  if (options.baseVersion !== undefined) calls.push({ ...save, ...minorArgs, p_base_version: options.baseVersion });
  calls.push({ ...save, ...minorArgs });
  if (options.minor) calls.push({ ...save, p_summary: save.p_summary || "Minor edit" });
  return calls;
}

/** Runs the calls from saveCalls (or restoreCalls) in order, moving on only while the function isn't found. */
export async function trySaveCalls<C, E extends { code?: string | null }, D>(
  calls: C[],
  rpc: (args: C) => PromiseLike<{ data: D | null; error: E | null }>,
): Promise<{ data: D | null; error: E | null }> {
  let result: { data: D | null; error: E | null } = { data: null, error: null };
  for (const call of calls) {
    result = await rpc(call);
    if (result.error?.code !== NO_SUCH_FUNCTION) return result;
  }
  return result;
}

/**
 * The form's contents as plain text, so someone whose save was refused can copy
 * their work before loading the latest version.
 */
export function inputAsText(input: SubmissionInput): string {
  const lines: string[] = [`Tags: ${input.tags.join(", ")}`, "", "Stem:", input.stem.trim(), "", "Options:"];
  OPTION_LETTERS.forEach((letter, i) => {
    const text = (input.options[letter] ?? "").trim();
    if (text) lines.push(`${i + 1}. ${text}${input.answer === letter ? "  (correct)" : ""}`);
    const reason = (input.optionExplanations?.[letter] ?? "").trim();
    if (text && reason) lines.push(`   Why: ${reason}`);
  });
  lines.push("", "Explanation:", input.explanation.trim());
  const refs = input.references
    .map((r) =>
      [
        ...[r.title, r.publisher, r.year, r.url, r.quote].map((v) => (v ?? "").trim()),
        ...(r.points ?? []).map((p) => [p.label.trim(), p.text.trim()].filter(Boolean).join(": ")),
      ]
        .filter(Boolean)
        .join(", "),
    )
    .filter(Boolean);
  if (refs.length) {
    lines.push("", "References:");
    for (const r of refs) lines.push(`- ${r}`);
  }
  return lines.join("\n") + "\n";
}

export type RestoreCall = {
  p_id: string;
  p_version: number;
  p_summary?: string;
  p_base_version?: number;
  p_renames?: Json;
};

/**
 * The revert_question calls to try, newest migration first, moving on only while the
 * function isn't found: with renames (0020, task 22.2), with the base version (0019),
 * with a summary (0015), and the original admin-only form (0009). Before 0015 runs,
 * only the original form exists.
 */
export function restoreCalls(
  args: { p_id: string; p_version: number; p_summary: string },
  options: { forAll: boolean; baseVersion?: number; renames?: { from: string; to: string }[] },
): RestoreCall[] {
  const plain = { p_id: args.p_id, p_version: args.p_version };
  if (!options.forAll) return [plain];
  const calls: RestoreCall[] = [];
  if (options.baseVersion !== undefined) {
    if (options.renames?.length) calls.push({ ...args, p_base_version: options.baseVersion, p_renames: options.renames });
    calls.push({ ...args, p_base_version: options.baseVersion });
  }
  calls.push(args);
  return calls;
}
