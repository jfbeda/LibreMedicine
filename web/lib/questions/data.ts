import { loadQuestionsFromDir } from "./load";
import type { Question } from "./types";

/**
 * Cached access to the question bank for pages. The files are read and checked
 * at build time, so the pages prerender as static HTML.
 */
export async function getAllQuestions(): Promise<Question[]> {
  "use cache";
  return loadQuestionsFromDir();
}

export async function getQuestion(id: string): Promise<Question | undefined> {
  return (await getAllQuestions()).find((q) => q.id === id);
}
