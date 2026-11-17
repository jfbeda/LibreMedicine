import type { ValidateFunction } from "ajv";
import { OPTION_LETTERS, type OptionLetter, type Question, type Reference } from "@/lib/questions/types";
import { TOPICS } from "@/lib/questions/topics";

/** What the "Write a question" form collects (all strings, straight from the form). */
export type SubmissionInput = {
  topic: string;
  extraTags: string;
  stem: string;
  options: Partial<Record<OptionLetter, string>>;
  answer: string;
  explanation: string;
  location: string;
  exam: string;
  difficulty: string;
  references: { title: string; publisher: string; year: string; url: string }[];
  needsReference: boolean;
  author: string;
  originalWork: boolean;
};

const TAG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Turns free text like "Heart Failure, ECG" into tags: ["heart-failure", "ecg"]. */
export function parseTags(text: string): string[] {
  return text
    .split(",")
    .map((t) =>
      t
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, ""),
    )
    .filter((t) => TAG.test(t));
}

/** A new question id: "<topic>-<6 random letters/digits>", e.g. "respiratory-k3f9q2". */
export function generateQuestionId(topic: string, random: () => number = Math.random): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  let suffix = "";
  for (let i = 0; i < 6; i++) suffix += alphabet[Math.floor(random() * alphabet.length)];
  const prefix = TAG.test(topic) ? topic : "question";
  return `${prefix}-${suffix}`;
}

/**
 * The plain-language checks, shared by the browser (as you type) and the server.
 * Returns a list of problems; empty means fine. The server also checks the JSON Schema.
 */
export function submissionProblems(input: SubmissionInput, validTopics: string[]): string[] {
  const problems: string[] = [];
  if (!validTopics.includes(input.topic)) problems.push("Choose a topic.");
  if (!input.stem.trim()) problems.push("Write the question (the stem).");

  const filled = OPTION_LETTERS.filter((l) => (input.options[l] ?? "").trim() !== "");
  const expected = OPTION_LETTERS.slice(0, filled.length);
  if (filled.length < 4) problems.push("Give at least four options (A to D).");
  else if (filled.join() !== expected.join())
    problems.push("Fill the options in order, without gaps (A, B, C, D, then E).");

  if (!filled.includes(input.answer as OptionLetter)) problems.push("Choose which option is the correct answer.");
  if (!input.explanation.trim()) problems.push("Explain why the answer is right and why each other option is wrong.");

  const difficulty = Number(input.difficulty);
  if (!Number.isInteger(difficulty) || difficulty < 1 || difficulty > 5)
    problems.push("Choose a difficulty from 1 to 5.");

  const refs = input.references.filter((r) => r.title.trim() || r.publisher.trim());
  if (refs.some((r) => !r.title.trim() || !r.publisher.trim()))
    problems.push("Each reference needs a title and a publisher.");
  if (refs.some((r) => r.url.trim() && !/^https:\/\/\S+$/.test(r.url.trim())))
    problems.push("Reference links must start with https://.");
  if (refs.some((r) => r.year.trim() && !/^(19|20|21)\d\d$/.test(r.year.trim())))
    problems.push("Reference years must be four digits.");
  if (refs.length === 0 && !input.needsReference) {
    problems.push("Add at least one reference, or tick “I can't add a reference yet”.");
  }

  if (!/^[A-Z]{2,5}$/.test(input.location.trim())) problems.push("Location must be a short code in capitals, like UK.");
  if (!/^[A-Z0-9-]+$/.test(input.exam.trim())) problems.push("Exam must be a code in capitals, like UKMLA.");
  if (!input.author.trim()) problems.push("Say how you'd like to be credited.");
  if (!input.originalWork) problems.push("Confirm that this question is your own original work.");
  return problems;
}

/** Builds the question exactly as it will appear in the file's front matter. */
export function buildQuestion(input: SubmissionInput, id: string): Question {
  const options: Partial<Record<OptionLetter, string>> = {};
  for (const l of OPTION_LETTERS) {
    const text = (input.options[l] ?? "").trim();
    if (text) options[l] = text;
  }
  const references: Reference[] = input.references
    .filter((r) => r.title.trim() && r.publisher.trim())
    .map((r) => ({
      title: r.title.trim(),
      publisher: r.publisher.trim(),
      ...(r.year.trim() ? { year: Number(r.year.trim()) } : {}),
      ...(r.url.trim() ? { url: r.url.trim() } : {}),
    }));
  const tags = [
    ...new Set([input.topic, ...parseTags(input.extraTags), ...(references.length === 0 ? ["needs-reference"] : [])]),
  ];

  return {
    id,
    format_version: 1,
    status: "draft-needs-clinical-review",
    stem: input.stem.trim(),
    options,
    answer: input.answer as OptionLetter,
    explanation: input.explanation.trim(),
    tags,
    location: input.location.trim(),
    exam: input.exam.trim(),
    difficulty_estimate: Number(input.difficulty),
    references,
    author: input.author.trim(),
    original_work: true,
    last_reviewed: null,
  };
}

/** Schema errors for a built question, in plain-ish words. */
export function schemaProblems(question: Question, validate: ValidateFunction): string[] {
  if (validate(question)) return [];
  return (validate.errors ?? []).map((e) => `${e.instancePath || "question"} ${e.message ?? "is invalid"}`);
}

/** Turns a saved question back into form input, for editing. */
export function questionToInput(q: Question): SubmissionInput {
  const topicTags = TOPICS.map((t) => t.tag);
  const topic = q.tags.find((t) => topicTags.includes(t)) ?? "";
  return {
    topic,
    extraTags: q.tags.filter((t) => t !== topic && t !== "needs-reference").join(", "),
    stem: q.stem,
    options: { A: "", B: "", C: "", D: "", E: "", ...q.options },
    answer: q.answer,
    explanation: q.explanation,
    location: q.location,
    exam: q.exam,
    difficulty: String(q.difficulty_estimate),
    references:
      q.references.length > 0
        ? q.references.map((r) => ({
            title: r.title,
            publisher: r.publisher,
            year: r.year ? String(r.year) : "",
            url: r.url ?? "",
          }))
        : [{ title: "", publisher: "", year: "", url: "" }],
    needsReference: q.references.length === 0,
    author: q.author,
    originalWork: false, // the author confirms again on every edit
  };
}
