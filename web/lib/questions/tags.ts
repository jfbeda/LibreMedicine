import { TOPICS } from "./topics";
import type { Question } from "./types";

/**
 * Community tags (Phase 20). Questions carry tags chosen by their writers and
 * editors; the bank's own usage decides which tags matter. Tags are lower-case
 * kebab-case ("emergency-medicine").
 */

/** How many tags a writer can choose (needs-reference is added on top, automatically). */
export const MIN_TAGS = 1;
export const MAX_TAGS = 5;
export const MAX_TAG_LENGTH = 40;

/** Tags the site adds by itself; writers can't choose or remove them. */
export const AUTOMATIC_TAGS = ["needs-reference"];

const TAG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** "Heart Failure" -> "heart-failure". Returns "" when nothing usable is left. */
export function normaliseTag(text: string): string {
  const tag = text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return TAG.test(tag) ? tag : "";
}

/** Problems with a writer's chosen tags; empty means fine. */
export function tagProblems(tags: string[]): string[] {
  const problems: string[] = [];
  if (tags.length < MIN_TAGS) problems.push("Add at least one tag, such as a specialty (for example paediatrics).");
  if (tags.length > MAX_TAGS) problems.push(`Use at most ${MAX_TAGS} tags.`);
  if (tags.some((t) => normaliseTag(t) !== t)) problems.push("Tags use lower-case letters, digits and hyphens.");
  if (tags.some((t) => t.length > MAX_TAG_LENGTH)) problems.push(`Keep each tag under ${MAX_TAG_LENGTH} characters.`);
  if (new Set(tags).size !== tags.length) problems.push("Each tag can only be added once.");
  if (tags.some((t) => AUTOMATIC_TAGS.includes(t)))
    problems.push("The needs-reference tag is added automatically when a question has no references.");
  return problems;
}

/** Adds typed text as a tag, or says why it can't be added. */
export function addTag(tags: string[], text: string): { tags: string[]; error?: string } {
  const tag = normaliseTag(text);
  if (!tag) return { tags, error: "Tags need at least one letter or digit." };
  if (tag.length > MAX_TAG_LENGTH) return { tags, error: `Keep each tag under ${MAX_TAG_LENGTH} characters.` };
  if (AUTOMATIC_TAGS.includes(tag))
    return { tags, error: "The needs-reference tag is added automatically when a question has no references." };
  if (tags.includes(tag)) return { tags, error: `“${tag}” is already added.` };
  if (tags.length >= MAX_TAGS) return { tags, error: `You can add up to ${MAX_TAGS} tags.` };
  return { tags: [...tags, tag] };
}

export type TagCount = { tag: string; count: number };

/** How many questions carry each tag, most used first (ties alphabetical). */
export function tagCounts(questions: Question[]): TagCount[] {
  const counts = new Map<string, number>();
  for (const q of questions) for (const tag of new Set(q.tags)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

/**
 * Suggestions for the tag box: tags already in the bank that match what's typed
 * (starting with it first, then containing it), most used first, leaving out
 * chosen and automatic tags.
 */
export function suggestTags(query: string, counts: TagCount[], chosen: string[], limit = 8): TagCount[] {
  const q = normaliseTag(query);
  const usable = counts
    .filter((c) => !chosen.includes(c.tag) && !AUTOMATIC_TAGS.includes(c.tag))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
  if (!q) return usable.slice(0, limit);
  const starts = usable.filter((c) => c.tag.startsWith(q));
  const contains = usable.filter((c) => !c.tag.startsWith(q) && c.tag.includes(q));
  return [...starts, ...contains].slice(0, limit);
}

/** A readable name: "emergency-medicine" -> "Emergency medicine" (featured specialties use their own label). */
export function tagLabel(tag: string): string {
  const featured = TOPICS.find((t) => t.tag === tag)?.label;
  if (featured) return featured;
  const words = tag.replace(/-/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}
