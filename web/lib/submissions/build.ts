import type { ValidateFunction } from "ajv";
import { OPTION_LETTERS, type OptionLetter, type Question, type Reference } from "@/lib/questions/types";
import { sortOptions } from "@/lib/questions/order";
import { editorPlaceholderProblems, toBoxNumbers, toFileLetters } from "@/lib/questions/placeholders";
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
  /** Optional image (uploaded to storage first) with its text description. */
  image?: { url: string; alt: string } | null;
  /** How to credit the writer. The server turns this into `author` (username or "Anonymous"). */
  credit: "username" | "anonymous";
  /** The credited name. Set by the server for new questions; kept as-is when editing. */
  author: string;
  originalWork: boolean;
};

/** The author shown for questions posted anonymously. */
export const ANONYMOUS = "Anonymous";

/** Tag given to a question that has no other tags. */
export const FALLBACK_TAG = "general";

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
  if (input.topic && !validTopics.includes(input.topic)) problems.push("Choose a topic from the list, or none.");
  if (!input.stem.trim()) problems.push("Write the question (the stem).");

  const filled = OPTION_LETTERS.filter((l) => (input.options[l] ?? "").trim() !== "");
  const expected = OPTION_LETTERS.slice(0, filled.length);
  if (filled.length < 4) problems.push("Give at least four options (1 to 4).");
  else if (filled.join() !== expected.join())
    problems.push("Fill the options in order, without gaps (1, 2, 3, 4, then 5).");

  if (!filled.includes(input.answer as OptionLetter)) problems.push("Choose which option is the correct answer.");
  if (!input.explanation.trim()) problems.push("Explain why the answer is right and why each other option is wrong.");
  else if (input.explanation.includes("______")) problems.push("Fill in the blanks (______) in the explanation.");
  // The editor numbers option boxes 1 to 5 (box 1 = A); placeholders use those numbers.
  problems.push(...editorPlaceholderProblems(input.explanation, filled.map((l) => OPTION_LETTERS.indexOf(l) + 1)));

  const difficulty = Number(input.difficulty);
  if (!Number.isInteger(difficulty) || difficulty < 1 || difficulty > 5)
    problems.push("Choose a difficulty from 1 to 5.");

  // A completely empty row is ignored. Anything else needs a title or a link (task 19.3).
  const refs = input.references.filter(
    (r) => r.title.trim() || r.publisher.trim() || r.year.trim() || r.url.trim(),
  );
  if (refs.some((r) => !r.title.trim() && !r.url.trim())) problems.push("Each reference needs a title or a link.");
  if (refs.some((r) => r.url.trim() && !/^https:\/\/\S+$/.test(r.url.trim())))
    problems.push("Reference links must start with https://.");
  if (refs.some((r) => r.year.trim() && !/^(19|20|21)\d\d$/.test(r.year.trim())))
    problems.push("Reference years must be four digits.");
  if (refs.length === 0 && !input.needsReference) {
    problems.push("Add at least one reference, or tick “I can't add a reference yet”.");
  }

  const location = input.location.trim();
  const exam = input.exam.trim();
  if (location && !/^[A-Z]{2,5}$/.test(location)) problems.push("Location must be a short code in capitals, like UK.");
  if (exam && !/^[A-Z0-9-]+$/.test(exam)) problems.push("Exam must be a code in capitals, like UKMLA.");
  if (input.image) {
    const alt = input.image.alt.trim();
    if (!alt) problems.push("Describe the image in a few words, for people using screen readers.");
    if (alt.length > 300) problems.push("Keep the image description under 300 characters.");
  }
  if (input.credit !== "username" && input.credit !== "anonymous") {
    problems.push("Choose whether to credit your username or post anonymously.");
  }
  if (!input.originalWork) problems.push("Confirm that this question is your own original work.");
  return problems;
}

/**
 * The form's reference rows as stored references: rows with a title or a link,
 * trimmed, with empty parts left out (task 19.3). Also used by the live preview.
 */
export function buildReferences(rows: SubmissionInput["references"]): Reference[] {
  return rows
    .filter((r) => r.title.trim() || r.url.trim())
    .map((r) => ({
      ...(r.title.trim() ? { title: r.title.trim() } : {}),
      ...(r.publisher.trim() ? { publisher: r.publisher.trim() } : {}),
      ...(r.year.trim() ? { year: Number(r.year.trim()) } : {}),
      ...(r.url.trim() ? { url: r.url.trim() } : {}),
    }));
}

/**
 * Builds the question exactly as it will appear in the file's front matter, with
 * its options sorted alphabetically (the answer and explanation letters follow).
 */
export function buildQuestion(input: SubmissionInput, id: string): Question {
  const options: Partial<Record<OptionLetter, string>> = {};
  for (const l of OPTION_LETTERS) {
    const text = (input.options[l] ?? "").trim();
    if (text) options[l] = text;
  }
  const references = buildReferences(input.references);
  const named = [...new Set([...(input.topic ? [input.topic] : []), ...parseTags(input.extraTags)])];
  const tags = [...(named.length ? named : [FALLBACK_TAG]), ...(references.length === 0 ? ["needs-reference"] : [])];

  const question: Question = {
    id,
    format_version: 1,
    stem: input.stem.trim(),
    options,
    answer: input.answer as OptionLetter,
    explanation: toFileLetters(input.explanation.trim()),
    tags,
    ...(input.location.trim() ? { location: input.location.trim() } : {}),
    ...(input.exam.trim() ? { exam: input.exam.trim() } : {}),
    difficulty_estimate: Number(input.difficulty),
    references,
    author: input.author.trim(),
    ...(input.image ? { image: { url: input.image.url, alt: input.image.alt.trim() } } : {}),
    original_work: true,
  };
  return sortOptions(question).question;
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
    extraTags: q.tags.filter((t) => t !== topic && t !== "needs-reference" && t !== FALLBACK_TAG).join(", "),
    stem: q.stem,
    options: { A: "", B: "", C: "", D: "", E: "", ...q.options },
    answer: q.answer,
    explanation: toBoxNumbers(q.explanation),
    location: q.location ?? "",
    exam: q.exam ?? "",
    difficulty: String(q.difficulty_estimate),
    references:
      q.references.length > 0
        ? q.references.map((r) => ({
            title: r.title ?? "",
            publisher: r.publisher ?? "",
            year: r.year ? String(r.year) : "",
            url: r.url ?? "",
          }))
        : [{ title: "", publisher: "", year: "", url: "" }],
    needsReference: q.references.length === 0,
    image: q.image ?? null,
    credit: q.author === ANONYMOUS ? "anonymous" : "username",
    author: q.author,
    originalWork: false, // the author confirms again on every edit
  };
}
