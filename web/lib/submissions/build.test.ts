import { beforeAll, describe, expect, it } from "vitest";
import type { ValidateFunction } from "ajv";
import { loadQuestionValidator } from "@/lib/questions/load";
import { seededRandom } from "@/lib/practice/select";
import {
  buildQuestion,
  generateQuestionId,
  parseTags,
  questionToInput,
  schemaProblems,
  submissionProblems,
  type SubmissionInput,
} from "./build";

const topics = ["respiratory", "cardiovascular"];
const valid = (over: Partial<SubmissionInput> = {}): SubmissionInput => ({
  topic: "respiratory",
  extraTags: "Asthma, Acute Care",
  stem: "  A 20-year-old has wheeze. What next?  ",
  options: { A: "One", B: "Two", C: "Three", D: "Four", E: "" },
  answer: "B",
  explanation: "Because two.",
  location: "UK",
  exam: "UKMLA",
  difficulty: "3",
  references: [{ title: "Some guideline", publisher: "Some body", year: "2024", url: "" }],
  needsReference: false,
  author: "Dr Example",
  originalWork: true,
  ...over,
});

let validate: ValidateFunction;
beforeAll(async () => {
  validate = await loadQuestionValidator();
});

describe("submissionProblems", () => {
  it("accepts a complete question", () => {
    expect(submissionProblems(valid(), topics)).toEqual([]);
  });

  it.each([
    [{ topic: "made-up" }, /topic/],
    [{ stem: "  " }, /stem/],
    [{ options: { A: "1", B: "2", C: "3" } }, /four options/],
    [{ options: { A: "1", B: "2", C: "", D: "4", E: "5" } }, /without gaps/],
    [{ answer: "E" }, /correct answer/],
    [{ explanation: "" }, /Explain/],
    [{ difficulty: "7" }, /difficulty/],
    [{ references: [], needsReference: false }, /reference/],
    [{ references: [{ title: "T", publisher: "", year: "", url: "" }] }, /title and a publisher/],
    [{ references: [{ title: "T", publisher: "P", year: "", url: "http://x" }] }, /https/],
    [{ location: "uk" }, /Location/],
    [{ author: "" }, /credited/],
    [{ originalWork: false }, /original work/],
  ] as [Partial<SubmissionInput>, RegExp][])("flags %j", (over, pattern) => {
    expect(submissionProblems(valid(over), topics).join(" ")).toMatch(pattern);
  });
});

describe("buildQuestion", () => {
  it("produces a question that passes the shared schema", () => {
    const q = buildQuestion(valid(), "respiratory-abc123");
    expect(schemaProblems(q, validate)).toEqual([]);
    expect(q).toMatchObject({
      id: "respiratory-abc123",
      status: "draft-needs-clinical-review",
      stem: "A 20-year-old has wheeze. What next?",
      tags: ["respiratory", "asthma", "acute-care"],
      difficulty_estimate: 3,
      original_work: true,
      last_reviewed: null,
    });
    expect(Object.keys(q.options)).toEqual(["A", "B", "C", "D"]);
    expect(q.references[0]).toEqual({ title: "Some guideline", publisher: "Some body", year: 2024 });
  });

  it("adds needs-reference when there are no references, and still passes the schema", () => {
    const q = buildQuestion(valid({ references: [], needsReference: true }), "respiratory-abc123");
    expect(q.tags).toContain("needs-reference");
    expect(schemaProblems(q, validate)).toEqual([]);
  });
});

describe("helpers", () => {
  it("parses tags", () => {
    expect(parseTags("Heart Failure, ECG,  , !!, a--b")).toEqual(["heart-failure", "ecg", "a-b"]);
  });

  it("generates valid ids", () => {
    const id = generateQuestionId("respiratory", seededRandom(7));
    expect(id).toMatch(/^respiratory-[a-z0-9]{6}$/);
    expect(generateQuestionId("BAD TOPIC", seededRandom(7))).toMatch(/^question-[a-z0-9]{6}$/);
  });
});

describe("questionToInput", () => {
  it("round-trips through buildQuestion (after re-confirming originality)", () => {
    const q = buildQuestion(valid(), "respiratory-abc123");
    const back = questionToInput(q);
    expect(back.originalWork).toBe(false);
    expect(buildQuestion({ ...back, originalWork: true }, q.id)).toEqual(q);
  });

  it("restores the needs-reference tick", () => {
    const q = buildQuestion(valid({ references: [], needsReference: true }), "respiratory-abc123");
    const back = questionToInput(q);
    expect(back.needsReference).toBe(true);
    expect(back.extraTags).not.toContain("needs-reference");
  });
});
