import { beforeAll, describe, expect, it } from "vitest";
import type { ValidateFunction } from "ajv";
import { loadQuestionValidator } from "@/lib/questions/load";
import { parseQuestionFile } from "@/lib/questions/parse";
import { buildQuestion, type SubmissionInput } from "@/lib/submissions/build";
import { questionToFile } from "./question-file";

const input: SubmissionInput = {
  topic: "respiratory",
  extraTags: "",
  stem: "Line one of the stem.\n\nWhat is the answer?",
  options: { A: "No", B: "yes", C: "On", D: "1.5", E: "A: tricky: colons" },
  answer: "B",
  explanation: "Because.\n\nA: no. C: on.",
  location: "UK",
  exam: "UKMLA",
  difficulty: "2",
  references: [{ title: "A guideline: with colon", publisher: "NICE", year: "2024", url: "https://example.org/x" }],
  needsReference: false,
  credit: "username",
  author: "Dr O'Brien",
  originalWork: true,
};

let validate: ValidateFunction;
beforeAll(async () => {
  validate = await loadQuestionValidator();
});

describe("questionToFile", () => {
  it("writes a file that the app's own parser and the shared schema accept, unchanged", () => {
    const q = buildQuestion(input, "respiratory-abc123");
    const file = questionToFile(q, "Submitted through the website.");
    expect(file.startsWith("---\nid: respiratory-abc123\n")).toBe(true);
    const parsed = parseQuestionFile("respiratory-abc123.md", file, validate);
    expect(parsed).toEqual(q);
  });

  it("quotes words that YAML 1.1 (PyYAML) would read as true/false", () => {
    const file = questionToFile(buildQuestion(input, "respiratory-abc123"));
    // (Options are sorted alphabetically on save, so check the quoting, not the letters.)
    expect(file).toMatch(/^ {2}[A-E]: "No"$/m);
    expect(file).toMatch(/^ {2}[A-E]: "yes"$/m);
    expect(file).toMatch(/^ {2}[A-E]: "On"$/m);
  });

  it("uses block style for multi-line text", () => {
    const file = questionToFile(buildQuestion(input, "respiratory-abc123"));
    expect(file).toMatch(/stem: \|/);
  });
});
