import type { Question } from "./types";

/**
 * Community tags (Phase 20). Questions carry tags chosen by their writers and
 * editors; usage across the bank decides which tags matter. This module is the
 * one place that normalises tags, counts them and turns them into labels.
 */

/** Lower-case kebab-case, as in the question schema. */
export const TAG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** How many tags a writer can choose in the editor (task 20.1). needs-reference doesn't count. */
export const MIN_TAGS = 1;
export const MAX_TAGS = 5;

/** Longest tag the editor accepts, in characters (the same as Stack Exchange). */
export const MAX_TAG_LENGTH = 35;

/** Tags the site sets itself; writers can't choose or remove them. */
export const AUTO_TAGS = ["needs-reference"] as const;

export function isAutoTag(tag: string): boolean {
  return (AUTO_TAGS as readonly string[]).includes(tag);
}

/**
 * Working tags that stay on a question but are never listed, counted or suggested
 * (24.8): flag-for-deletion asks an admin to delete the question.
 */
export const HIDDEN_TAGS = ["flag-for-deletion"] as const;

export function isHiddenTag(tag: string): boolean {
  return (HIDDEN_TAGS as readonly string[]).includes(tag);
}

/** "Heart Failure " -> "heart-failure". Returns "" when nothing usable is left. */
export function normaliseTag(text: string): string {
  const tag = text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return TAG_PATTERN.test(tag) ? tag : "";
}

/** Turns free text like "Heart Failure, ECG" into tags: ["heart-failure", "ecg"]. */
export function parseTags(text: string): string[] {
  return text
    .split(",")
    .map(normaliseTag)
    .filter((t) => t !== "");
}

/** Longest tag description (task 20.7), in characters. */
export const MAX_TAG_DESCRIPTION = 300;

/** Problems with a tag description; empty means fine. An empty description clears it. */
export function tagDescriptionProblems(text: string): string[] {
  return text.trim().length > MAX_TAG_DESCRIPTION
    ? [`Keep the description under ${MAX_TAG_DESCRIPTION + 1} characters.`]
    : [];
}

/** Merged tags (task 20.6): a synonym (from) and the tag it was merged into (to). */
export type TagSynonym = { from: string; to: string };

/** The tag to save for what was typed: the main tag if it's a merged synonym. */
export function resolveTag(tag: string, synonyms: TagSynonym[] = []): string {
  return synonyms.find((s) => s.from === tag)?.to ?? tag;
}

/**
 * The writer's tags as they will be stored: normalised, merged synonyms replaced by
 * their main tag, without duplicates or empty entries, and without automatic tags
 * (the site adds those itself).
 */
export function cleanTags(tags: string[], synonyms: TagSynonym[] = []): string[] {
  return [...new Set(tags.map((t) => resolveTag(normaliseTag(t), synonyms)))].filter(
    (t) => t !== "" && !isAutoTag(t),
  );
}

/** Tags with `from` replaced by `to`, keeping order and removing duplicates (as merge_tag does in SQL). */
export function replaceTag(tags: string[], from: string, to: string): string[] {
  return [...new Set(tags.map((t) => (t === from ? to : t)))];
}

/** Plain-language problems with a writer's chosen tags; empty means fine. */
export function tagProblems(tags: string[]): string[] {
  const clean = cleanTags(tags);
  const problems: string[] = [];
  if (clean.length < MIN_TAGS) problems.push("Add at least one tag, for example a specialty or the condition.");
  if (clean.length > MAX_TAGS) problems.push(`Use at most ${MAX_TAGS} tags.`);
  if (clean.some((t) => t.length > MAX_TAG_LENGTH))
    problems.push(`Keep each tag under ${MAX_TAG_LENGTH + 1} characters.`);
  return problems;
}

/** Short words written in capitals inside labels ("upper-gi-bleeding" -> "Upper GI bleeding"). */
const ACRONYMS = new Set(["ecg", "gi", "copd", "ent", "hiv", "icu", "ckd", "aki", "ibd", "ct", "mri", "uti", "dka"]);

/** A readable label: "emergency-medicine" -> "Emergency medicine", "ecg" -> "ECG". */
export function tagLabel(tag: string): string {
  const words = tag.split("-").map((w) => (ACRONYMS.has(w) ? w.toUpperCase() : w));
  const text = words.join(" ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export type TagCount = { tag: string; count: number };

/** Most used first, then alphabetical. */
function byUse(a: TagCount, b: TagCount): number {
  return b.count - a.count || a.tag.localeCompare(b.tag);
}

/**
 * How many questions carry each tag, most used first. Pass the questions people can
 * see (hidden and out-of-rotation questions left out), so counts match the lists.
 * Hidden working tags (flag-for-deletion) are left out, so they appear in no tag list.
 */
export function tagCounts(questions: Question[]): TagCount[] {
  const counts = new Map<string, number>();
  for (const q of questions)
    for (const t of new Set(q.tags)) if (!isHiddenTag(t)) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts].map(([tag, count]) => ({ tag, count })).sort(byUse);
}

/**
 * The tags page's filter: keeps tags whose name or label contains what's typed
 * (spaces count as hyphens, case doesn't matter), in their original order.
 */
export function filterTags<T extends { tag: string; label?: string; description?: string }>(
  tags: T[],
  query: string,
): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return tags;
  const asTag = q.replace(/[^a-z0-9]+/g, "-");
  return tags.filter(
    (t) =>
      t.tag.includes(asTag) ||
      (t.label ?? "").toLowerCase().includes(q) ||
      (t.description ?? "").toLowerCase().includes(q),
  );
}

/**
 * Suggestions for the editor's tag field: tags starting with what's typed come first,
 * then tags with a word starting with it, then any other tag containing it, each
 * group most used first. Chosen and automatic tags are left out. An empty query
 * gives the most used tags.
 */
export function suggestTags(
  counts: TagCount[],
  query: string,
  chosen: string[],
  limit = 8,
  synonyms: TagSynonym[] = [],
): (TagCount & { via?: string })[] {
  const q = query
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+/, "");
  const merged = new Set(synonyms.map((s) => s.from));
  const available = counts.filter((c) => !chosen.includes(c.tag) && !isAutoTag(c.tag) && !merged.has(c.tag));
  if (!q) return [...available].sort(byUse).slice(0, limit);
  const rank = (tag: string) =>
    tag.startsWith(q) ? 0 : tag.includes(`-${q}`) ? 1 : tag.includes(q) ? 2 : -1;
  // A merged synonym that starts with what's typed suggests its main tag first ("af → atrial-fibrillation").
  const viaSynonym = synonyms
    .filter((s) => s.from.startsWith(q) && !chosen.includes(s.to))
    .map((s) => ({ tag: s.to, count: counts.find((c) => c.tag === s.to)?.count ?? 0, via: s.from }));
  const direct = available
    .map((c) => ({ c, r: rank(c.tag) }))
    .filter((x) => x.r >= 0)
    .sort((a, b) => a.r - b.r || byUse(a.c, b.c))
    .map((x) => x.c);
  const seen = new Set<string>();
  return [...viaSynonym, ...direct].filter((s) => !seen.has(s.tag) && seen.add(s.tag)).slice(0, limit);
}
