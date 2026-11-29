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

/** Runs the calls from saveCalls in order, moving on only while the function isn't found. */
export async function trySaveCalls<E extends { code?: string | null }, D>(
  calls: SaveCall[],
  rpc: (args: SaveCall) => PromiseLike<{ data: D | null; error: E | null }>,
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
  });
  lines.push("", "Explanation:", input.explanation.trim());
  const refs = input.references.filter((r) => Object.values(r).some((v) => String(v ?? "").trim()));
  if (refs.length) {
    lines.push("", "References:");
    for (const r of refs) lines.push(`- ${Object.values(r).map((v) => String(v ?? "").trim()).filter(Boolean).join(", ")}`);
  }
  return lines.join("\n") + "\n";
}
