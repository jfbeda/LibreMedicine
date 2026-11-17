import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { compileQuestionSchema, isQuestionFilename, parseQuestionFile, QuestionFileError } from "./parse";
import type { Question } from "./types";

/** The repository root (web/ is one level below it). */
export const REPO_ROOT = path.resolve(process.cwd(), "..");

/**
 * Loads every question in a directory, checked against the shared schema.
 * Throws one error listing every bad file, so a broken question fails the build.
 * Questions are returned sorted by id.
 */
export async function loadQuestionsFromDir(
  questionsDir = path.join(REPO_ROOT, "questions"),
  schemaPath = path.join(REPO_ROOT, "schema", "question.schema.json"),
): Promise<Question[]> {
  const validate = compileQuestionSchema(JSON.parse(await readFile(schemaPath, "utf8")));
  const filenames = (await readdir(questionsDir)).filter(isQuestionFilename).sort();

  const questions: Question[] = [];
  const problems: string[] = [];
  for (const filename of filenames) {
    try {
      questions.push(parseQuestionFile(filename, await readFile(path.join(questionsDir, filename), "utf8"), validate));
    } catch (error) {
      problems.push(error instanceof QuestionFileError ? error.message : `${filename}: ${String(error)}`);
    }
  }

  const seen = new Set<string>();
  for (const q of questions) {
    if (seen.has(q.id)) problems.push(`duplicate id "${q.id}"`);
    seen.add(q.id);
  }

  if (problems.length) {
    throw new Error(
      `Invalid question files (run: .venv/bin/python scripts/validate_questions.py):\n${problems.join("\n")}`,
    );
  }
  return questions;
}
