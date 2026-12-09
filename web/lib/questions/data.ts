import { cacheLife, cacheTag } from "next/cache";
import { detailChoices, type DetailChoices } from "./details";
import { getCommunityQuality, isOutOfBank, type CommunityQuality } from "@/lib/quality/community";
import { createPublicClient } from "@/lib/supabase/public";
import { baseVersionOf } from "./conflict";
import { loadQuestionsFromDir, loadQuestionValidator } from "./load";
import { mergeBank, type BankRow, type MergedBank } from "./merge";
import { tagCounts, type TagCount, type TagSynonym } from "./tags";
import type { Question } from "./types";

/** Cache tag for everything read from the question bank. Server Actions call updateTag(BANK_TAG) after a save. */
export const BANK_TAG = "bank";

/** The question files in questions/ (read and checked at build time). */
export async function getFileQuestions(): Promise<Question[]> {
  "use cache";
  cacheLife("max");
  return loadQuestionsFromDir();
}

/** Rows from bank_questions (questions written or edited on the site). Empty if unavailable. */
async function getBankRows(): Promise<BankRow[]> {
  const supabase = createPublicClient();
  if (!supabase) return [];
  const { data, error } = await supabase.from("bank_questions").select("id, content, hidden, version, source");
  if (error) {
    // Before migration 0009 has been run, the table doesn't exist: just use the files.
    console.error("Could not load bank questions:", error.message);
    return [];
  }
  return (data ?? []) as BankRow[];
}

/**
 * When each site question was added and last changed (37.4, for sorting the Questions
 * page), cached with the bank. Questions only in files have no entry. Null if unavailable.
 */
export async function getQuestionDates(): Promise<Record<string, { createdAt: string; updatedAt: string }> | null> {
  "use cache";
  cacheTag(BANK_TAG);
  cacheLife("hours");
  const supabase = createPublicClient();
  if (!supabase) return null;
  const { data, error } = await supabase.from("bank_questions").select("id, created_at, updated_at");
  if (error || !data) return null;
  return Object.fromEntries(data.map((r) => [r.id, { createdAt: r.created_at, updatedAt: r.updated_at }]));
}

/** Ids of questions an admin deleted (24.8). Empty if unavailable (before migration 0021). */
async function getDeletedIds(): Promise<Set<string>> {
  const supabase = createPublicClient();
  if (!supabase) return new Set();
  const { data, error } = await supabase.from("deleted_questions").select("question_id");
  if (error) return new Set();
  return new Set((data ?? []).map((r) => r.question_id));
}

/**
 * The whole bank: question files merged with site questions and edits, minus deleted
 * questions. Cached and tagged, so pages stay fast and a save shows up straight away
 * (updateTag).
 */
export async function getBank(): Promise<MergedBank> {
  "use cache";
  cacheTag(BANK_TAG);
  cacheLife("hours");
  const [files, rows, validate, deletedIds] = await Promise.all([
    getFileQuestions(),
    getBankRows(),
    loadQuestionValidator(),
    getDeletedIds(),
  ]);
  const merged = mergeBank(files, rows, validate, deletedIds);
  if (merged.invalid.length) console.error("Skipped invalid bank questions:", merged.invalid.join(", "));
  return merged;
}

/** Every visible question, sorted by id. */
export async function getAllQuestions(): Promise<Question[]> {
  return (await getBank()).questions;
}

export async function getQuestion(id: string): Promise<Question | undefined> {
  return (await getAllQuestions()).find((q) => q.id === id);
}

/**
 * The version an edit of this question starts from (22.1), read from the same cached
 * bank as the question itself, so the two always match: 0 for a file question that has
 * never been saved on the site.
 */
export async function getBaseVersion(id: string): Promise<number> {
  return baseVersionOf((await getBank()).versions, id);
}

/**
 * Questions to list and practise: the bank minus questions hidden by low ratings or
 * out of rotation after error reports. Direct links still work (with a notice).
 */
export async function getListedQuestions(): Promise<{ questions: Question[]; community: CommunityQuality }> {
  const [all, community] = await Promise.all([getAllQuestions(), getCommunityQuality()]);
  return { questions: all.filter((q) => !isOutOfBank(q, community)), community };
}

/**
 * How many listed questions carry each tag, most used first (task 20.2). The one
 * source for tag counts: the tags page, the Topics page, Practise and the editor's
 * suggestions all use it, so their numbers agree with the question lists.
 */
export async function getTagCounts(): Promise<TagCount[]> {
  return tagCounts((await getListedQuestions()).questions);
}

/** Locations and exams for the question form: the standard ones and any already in the bank (33.12). */
export async function getDetailChoices(): Promise<DetailChoices> {
  return detailChoices(await getAllQuestions());
}

/**
 * Tag descriptions (task 20.7), cached with the bank, as { tag: description }, leaving
 * out empty ones. `available` is false before migration 0017 runs, so editing is hidden.
 */
export async function getTagDescriptions(): Promise<{ available: boolean; descriptions: Record<string, string> }> {
  "use cache";
  cacheTag(BANK_TAG);
  cacheLife("hours");
  const supabase = createPublicClient();
  if (!supabase) return { available: false, descriptions: {} };
  const { data, error } = await supabase.from("tag_descriptions").select("tag, description");
  if (error) return { available: false, descriptions: {} };
  const descriptions: Record<string, string> = {};
  for (const r of data ?? []) if (r.description.trim()) descriptions[r.tag] = r.description;
  return { available: true, descriptions };
}

/** Merged tags (task 20.6), cached with the bank. Empty if unavailable (before migration 0016). */
export async function getTagSynonyms(): Promise<TagSynonym[]> {
  "use cache";
  cacheTag(BANK_TAG);
  cacheLife("hours");
  const supabase = createPublicClient();
  if (!supabase) return [];
  const { data, error } = await supabase.from("tag_synonyms").select("from_tag, to_tag");
  if (error) return [];
  return (data ?? []).map((r) => ({ from: r.from_tag, to: r.to_tag }));
}
