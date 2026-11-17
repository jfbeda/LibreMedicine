import Ajv2020, { type ValidateFunction } from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { parse as parseYaml } from "yaml";
import type { Question } from "./types";

/** Files in questions/ that are not questions (same list as scripts/validate_questions.py). */
export function isQuestionFilename(filename: string): boolean {
  return filename.endsWith(".md") && !filename.startsWith("_") && filename !== "LICENSE.md" && filename !== "README.md";
}

/** Builds a validator from the shared JSON Schema (schema/question.schema.json). */
export function compileQuestionSchema(schema: object): ValidateFunction {
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  addFormats(ajv);
  return ajv.compile(schema);
}

/** Splits a file into its YAML front matter and Markdown body. Returns null if there is no front matter. */
export function splitFrontMatter(text: string): { frontMatter: string; body: string } | null {
  const match = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n([\s\S]*))?$/.exec(text);
  if (!match) return null;
  return { frontMatter: match[1], body: match[2] ?? "" };
}

export class QuestionFileError extends Error {
  constructor(
    public readonly filename: string,
    public readonly problems: string[],
  ) {
    super(`${filename}:\n  - ${problems.join("\n  - ")}`);
    this.name = "QuestionFileError";
  }
}

/**
 * Parses and checks one question file. Throws QuestionFileError listing every problem.
 * Checks: front matter present, valid YAML, matches the schema, filename equals id,
 * and the answer is one of the question's options.
 */
export function parseQuestionFile(filename: string, text: string, validate: ValidateFunction): Question {
  const parts = splitFrontMatter(text);
  if (!parts) throw new QuestionFileError(filename, ["no YAML front matter (the file must start with ---)"]);

  let data: unknown;
  try {
    data = parseYaml(parts.frontMatter);
  } catch (error) {
    throw new QuestionFileError(filename, [`front matter is not valid YAML: ${(error as Error).message}`]);
  }

  const problems: string[] = [];
  if (!validate(data)) {
    for (const err of validate.errors ?? []) {
      problems.push(`${err.instancePath || "(top level)"} ${err.message ?? "is invalid"}`);
    }
    throw new QuestionFileError(filename, problems);
  }

  const question = data as Question;
  const expectedId = filename.replace(/\.md$/, "");
  if (question.id !== expectedId) problems.push(`id "${question.id}" does not match the filename "${expectedId}"`);
  if (question.options[question.answer] === undefined) {
    problems.push(`answer "${question.answer}" is not one of the options`);
  }
  if (problems.length) throw new QuestionFileError(filename, problems);

  return question;
}
