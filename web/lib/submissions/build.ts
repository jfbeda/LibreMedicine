import type { ValidateFunction } from "ajv";
import { OPTION_LETTERS, type OptionLetter, type Question, type Reference } from "@/lib/questions/types";
import { pointKey } from "@/lib/questions/references";
import { sortOptions } from "@/lib/questions/order";
import { editorPlaceholderProblems, toBoxNumbers, toFileLetters } from "@/lib/questions/placeholders";
import { citationProblems, citedNumbers, renumberCitations } from "@/lib/questions/citations";
import { cleanTags, isAutoTag, tagProblems, TAG_PATTERN } from "@/lib/questions/tags";
import { buildImage, imageCreditProblems, imageToInput, type ImageInput } from "@/lib/images/credit";

export { parseTags } from "@/lib/questions/tags";

/** What the "Write a question" form collects (strings straight from the form). */
export type SubmissionInput = {
  /** The writer's tags (1 to 5); needs-reference is added automatically, never chosen (task 20.1). */
  tags: string[];
  stem: string;
  options: Partial<Record<OptionLetter, string>>;
  answer: string;
  explanation: string;
  /**
   * Why each option is right or wrong (26.5), keyed like `options` (form box letters),
   * in editor text (\answer1…). Optional; a reason for an empty box is dropped.
   */
  optionExplanations?: Partial<Record<OptionLetter, string>>;
  location: string;
  exam: string;
  /**
   * The writer's difficulty estimate ("1" to "5"). Not on the form since task 24.3: it's only
   * carried through when editing a question that already has one, so its value is kept.
   */
  difficulty?: string;
  /**
   * `quote`: the sentence being cited (41.5); `points`: particular parts of the source, such as
   * NICE recommendation 1.3.4, with what each says (47.1). Both optional so older callers needn't send them.
   */
  references: ReferenceRow[];
  needsReference: boolean;
  /** Optional image (uploaded to storage first) with its description, credit and confirmations (21.3). */
  image?: ImageInput | null;
  /**
   * Who an own-work image is credited to. Set by the server: for a new question the
   * question's credit, for an edit the editor's username (or the existing credit if
   * the image didn't change). Falls back to `author`.
   */
  imageAuthor?: string;
  /** How to credit the writer. The server turns this into `author` (username or "Anonymous"). */
  credit: "username" | "anonymous";
  /** The credited name. Set by the server for new questions; kept as-is when editing. */
  author: string;
  originalWork: boolean;
};

/** One reference's boxes in the editor. */
export type ReferenceRow = {
  title: string;
  publisher: string;
  year: string;
  url: string;
  quote?: string;
  points?: PointRow[];
};

/** One point's boxes (47.1): its number or name ("1.3.4") and what it says. */
export type PointRow = { label: string; text: string };

/** The author shown for questions posted anonymously. */
export const ANONYMOUS = "Anonymous";

/**
 * A new question id: "<first tag>-<6 random letters/digits>", e.g. "respiratory-k3f9q2".
 * Long tags fall back to "question", so ids stay short.
 */
export function generateQuestionId(tag: string | undefined, random: () => number = Math.random): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  let suffix = "";
  for (let i = 0; i < 6; i++) suffix += alphabet[Math.floor(random() * alphabet.length)];
  const prefix = tag && TAG_PATTERN.test(tag) && tag.length <= 40 ? tag : "question";
  return `${prefix}-${suffix}`;
}

/**
 * The plain-language checks, shared by the browser (as you type) and the server.
 * Returns a list of problems; empty means fine. The server also checks the JSON Schema.
 */
export function submissionProblems(input: SubmissionInput): string[] {
  const problems: string[] = [];
  problems.push(...tagProblems(input.tags));
  if (!input.stem.trim()) problems.push("Write the question (the stem).");

  const filled = OPTION_LETTERS.filter((l) => (input.options[l] ?? "").trim() !== "");
  const expected = OPTION_LETTERS.slice(0, filled.length);
  if (filled.length < 4) problems.push("Give at least four options (1 to 4).");
  else if (filled.join() !== expected.join())
    problems.push("Fill the options in order, without gaps (1, 2, 3, 4, then 5).");

  if (!filled.includes(input.answer as OptionLetter)) problems.push("Choose which option is the correct answer.");
  if (!input.explanation.trim()) {
    if (!everyWrongOptionExplained(input))
      problems.push("Write the explanation, or say why each wrong option is wrong in the boxes under the options.");
  } else if (input.explanation.includes("______")) problems.push("Fill in the blanks (______) in the explanation.");
  // The editor numbers option boxes 1 to 5 (box 1 = A); placeholders use those numbers.
  const boxes = filled.map((l) => OPTION_LETTERS.indexOf(l) + 1);
  problems.push(...editorPlaceholderProblems(input.explanation, boxes));
  problems.push(...editorCitationProblems(input.explanation, input.references));
  for (const l of filled) {
    const reason = reasonText(input, l);
    if (!reason) continue;
    const where = `Option ${OPTION_LETTERS.indexOf(l) + 1}'s reason`;
    if (reason.includes("______")) problems.push(`Fill in the blanks (______) in ${where.toLowerCase()}.`);
    problems.push(...editorPlaceholderProblems(reason, boxes, where));
    problems.push(...editorCitationProblems(reason, input.references, where));
  }

  if (difficultyOf(input) === null && (input.difficulty ?? "").trim() !== "")
    problems.push("The difficulty estimate must be from 1 to 5.");

  // A completely empty row is ignored. Anything else needs a title or a link (task 19.3).
  const refs = input.references.filter(rowHasContent);
  if (refs.some((r) => !r.title.trim() && !r.url.trim())) problems.push("Each reference needs a title or a link.");
  if (refs.length > MAX_REFERENCES) problems.push(`A question can have up to ${MAX_REFERENCES} references.`);
  if (refs.some((r) => r.url.trim() && !/^https:\/\/\S+$/.test(r.url.trim())))
    problems.push("Reference links must start with https://.");
  if (refs.some((r) => r.year.trim() && !/^(19|20|21)\d\d$/.test(r.year.trim())))
    problems.push("Reference years must be four digits.");
  if (refs.some((r) => (r.quote ?? "").trim().length > MAX_QUOTE_LENGTH))
    problems.push(`A sentence being cited can be up to ${MAX_QUOTE_LENGTH} characters: quote just the part that supports the claim.`);
  input.references.forEach((r, i) => {
    if (rowHasContent(r)) problems.push(...pointProblems(r.points ?? [], i + 1));
  });
  if (refs.length === 0 && !input.needsReference) {
    problems.push("Add at least one reference, or tick “I can't add a reference yet”.");
  }

  const location = input.location.trim();
  const exam = input.exam.trim();
  if (location && !/^[A-Z]{2,5}$/.test(location)) problems.push("Location must be a short code in capitals, like UK.");
  if (exam && !/^[A-Z0-9-]+$/.test(exam)) problems.push("Exam must be a code in capitals, like UKMLA.");
  if (input.image) problems.push(...imageCreditProblems(input.image));
  if (input.credit !== "username" && input.credit !== "anonymous") {
    problems.push("Choose whether to credit your username or post anonymously.");
  }
  if (!input.originalWork) problems.push("Confirm that this question is your own original work.");
  return problems;
}

/**
 * The most references a question can have. There's no limit in practice (41.8, the owner's
 * request); this ceiling only stops the form or the database being abused. Matches the schema.
 */
export const MAX_REFERENCES = 50;

/** The longest sentence being cited (41.5): a sentence or two, not a passage. */
export const MAX_QUOTE_LENGTH = 1000;

/** The most points one reference can have (47.1), and the longest label, such as "1.3.4". */
export const MAX_POINTS = 30;
export const MAX_POINT_LABEL = 40;

/** A row with anything typed in it; a completely empty row is ignored. */
function rowHasContent(r: ReferenceRow): boolean {
  return Boolean(
    r.title.trim() ||
      r.publisher.trim() ||
      r.year.trim() ||
      r.url.trim() ||
      (r.quote ?? "").trim() ||
      (r.points ?? []).some((p) => p.label.trim() || p.text.trim()),
  );
}

/** Problems with one reference's points (47.1). `n` is the reference's box number. */
function pointProblems(points: PointRow[], n: number): string[] {
  const problems: string[] = [];
  const filled = points.filter((p) => p.label.trim() || p.text.trim());
  if (filled.length > MAX_POINTS) problems.push(`Reference ${n} can have up to ${MAX_POINTS} points.`);
  const seen = new Set<string>();
  for (const p of filled) {
    const label = p.label.trim();
    if (!label) problems.push(`Reference ${n}: give each point its number, such as 1.3.4.`);
    else if (!p.text.trim()) problems.push(`Reference ${n}: paste what ${label} says, or remove that point.`);
    if (label.length > MAX_POINT_LABEL)
      problems.push(`Reference ${n}: a point's number can be up to ${MAX_POINT_LABEL} characters.`);
    if (quoteText(p.text).length > MAX_QUOTE_LENGTH)
      problems.push(`Reference ${n}: what a point says can be up to ${MAX_QUOTE_LENGTH} characters.`);
    if (label && seen.has(pointKey(label))) problems.push(`Reference ${n} has ${label} more than once.`);
    if (label) seen.add(pointKey(label));
  }
  return [...new Set(problems)];
}

/** The points worth saving: both boxes filled in, tidied like the quote. */
function buildPoints(points: PointRow[] | undefined): { label: string; text: string }[] {
  return (points ?? [])
    .map((p) => ({ label: p.label.trim().replace(/\s+/g, " "), text: quoteText(p.text) }))
    .filter((p) => p.label && p.text);
}

/** A pasted quote, trimmed, with line breaks and runs of spaces made single spaces (PDFs break lines mid-sentence). */
function quoteText(quote: string | undefined): string {
  return (quote ?? "").replace(/\s+/g, " ").trim();
}

/** A reference row counts once it has a title or a link (the same rule as buildReferences). */
const isFilledReference = (r: SubmissionInput["references"][number]) => Boolean(r.title.trim() || r.url.trim());

/**
 * Citation problems in editor text (26.6). The editor numbers reference boxes 1, 2, 3…
 * by position, so \cite{n} means box n; it must exist and be filled in.
 */
function editorCitationProblems(text: string, rows: SubmissionInput["references"], where = "The explanation"): string[] {
  const problems = citationProblems(text, rows.length, where);
  for (const n of citedNumbers(text)) {
    if (n >= 1 && n <= rows.length && !isFilledReference(rows[n - 1]))
      problems.push(`${where} cites reference ${n}, but it's empty. Give it a title or a link.`);
  }
  return problems;
}

/**
 * Editor reference box number -> number in the saved list. Empty boxes are left out
 * when saving, so a later box moves up; citations follow it.
 */
function referenceNumbering(rows: SubmissionInput["references"]): Map<number, number | null> {
  const mapping = new Map<number, number | null>();
  let next = 1;
  rows.forEach((r, i) => mapping.set(i + 1, isFilledReference(r) ? next++ : null));
  return mapping;
}

/** Editor text with its \\cite numbers as they'll be saved (empty boxes left out), e.g. for the preview. */
export function citationsAsSaved(text: string, rows: SubmissionInput["references"]): string {
  return renumberCitations(text, referenceNumbering(rows));
}

/**
 * True when every option that isn't the correct answer has a reason (36.8): then the
 * explanation may be left empty, as the reasons under the options say it all.
 */
export function everyWrongOptionExplained(input: SubmissionInput): boolean {
  const filled = OPTION_LETTERS.filter((l) => (input.options[l] ?? "").trim() !== "");
  const wrong = filled.filter((l) => l !== input.answer);
  return wrong.length > 0 && filled.includes(input.answer as OptionLetter) && wrong.every((l) => reasonText(input, l) !== "");
}

/** An option's reason from the form, trimmed; "" if missing or not text (the server gets whatever is sent). */
function reasonText(input: SubmissionInput, letter: OptionLetter): string {
  const raw = input.optionExplanations?.[letter];
  return typeof raw === "string" ? raw.trim() : "";
}

/** The carried-through difficulty estimate as a number, or null if there's none (or it isn't 1 to 5). */
function difficultyOf(input: SubmissionInput): number | null {
  const text = (input.difficulty ?? "").trim();
  if (!text) return null;
  const n = Number(text);
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : null;
}

/**
 * The form's reference rows as stored references: rows with a title or a link,
 * trimmed, with empty parts left out (task 19.3). Also used by the live preview.
 */
export function buildReferences(rows: SubmissionInput["references"]): Reference[] {
  return rows
    .filter(isFilledReference)
    .map((r) => ({
      ...(r.title.trim() ? { title: r.title.trim() } : {}),
      ...(r.publisher.trim() ? { publisher: r.publisher.trim() } : {}),
      ...(r.year.trim() ? { year: Number(r.year.trim()) } : {}),
      ...(r.url.trim() ? { url: r.url.trim() } : {}),
      ...(quoteText(r.quote) ? { quote: quoteText(r.quote) } : {}),
      ...(buildPoints(r.points).length > 0 ? { points: buildPoints(r.points) } : {}),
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
  const tags = [...cleanTags(input.tags), ...(references.length === 0 ? ["needs-reference"] : [])];
  const difficulty = difficultyOf(input);
  // Reasons only for options that exist, trimmed, empty ones left out (26.5).
  // Citations follow their reference when empty boxes are dropped (26.6).
  const numbering = referenceNumbering(input.references);
  const toFile = (text: string) => renumberCitations(toFileLetters(text), numbering);
  const reasons: Partial<Record<OptionLetter, string>> = {};
  for (const l of OPTION_LETTERS) {
    const reason = reasonText(input, l);
    if (options[l] !== undefined && reason) reasons[l] = toFile(reason);
  }

  const question: Question = {
    id,
    format_version: 1,
    stem: input.stem.trim(),
    options,
    answer: input.answer as OptionLetter,
    explanation: toFile(input.explanation.trim()),
    ...(Object.keys(reasons).length > 0 ? { option_explanations: reasons } : {}),
    tags,
    ...(input.location.trim() ? { location: input.location.trim() } : {}),
    ...(input.exam.trim() ? { exam: input.exam.trim() } : {}),
    ...(difficulty !== null ? { difficulty_estimate: difficulty } : {}),
    references,
    author: input.author.trim(),
    ...(input.image ? { image: buildImage(input.image, (input.imageAuthor ?? input.author).trim()) } : {}),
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
export function questionToInput(stored: Question): SubmissionInput {
  // Boxes in the order students see the options (39.5): every save sorts them already,
  // but a restored old version, or one saved before 16.6, may not be.
  const q = sortOptions(stored).question;
  return {
    tags: q.tags.filter((t) => !isAutoTag(t)),
    stem: q.stem,
    options: { A: "", B: "", C: "", D: "", E: "", ...q.options },
    answer: q.answer,
    explanation: toBoxNumbers(q.explanation),
    optionExplanations: Object.fromEntries(
      OPTION_LETTERS.map((l) => [l, q.option_explanations?.[l] ? toBoxNumbers(q.option_explanations[l]) : ""]),
    ),
    location: q.location ?? "",
    exam: q.exam ?? "",
    ...(q.difficulty_estimate !== undefined ? { difficulty: String(q.difficulty_estimate) } : {}),
    references:
      q.references.length > 0
        ? q.references.map((r) => ({
            title: r.title ?? "",
            publisher: r.publisher ?? "",
            year: r.year ? String(r.year) : "",
            url: r.url ?? "",
            quote: r.quote ?? "",
            points: (r.points ?? []).map((p) => ({ label: p.label, text: p.text })),
          }))
        : [{ title: "", publisher: "", year: "", url: "", quote: "", points: [] }],
    needsReference: q.references.length === 0,
    image: q.image ? imageToInput(q.image) : null,
    credit: q.author === ANONYMOUS ? "anonymous" : "username",
    author: q.author,
    originalWork: false, // the author confirms again on every edit
  };
}
