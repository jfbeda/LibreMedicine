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
  credit: "username",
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
    [{ stem: "  " }, /stem/],
    [{ options: { A: "1", B: "2", C: "3" } }, /four options/],
    [{ options: { A: "1", B: "2", C: "", D: "4", E: "5" } }, /without gaps/],
    [{ answer: "E" }, /correct answer/],
    [{ explanation: "" }, /Explain/],
    [{ difficulty: "7" }, /difficulty/],
    [{ references: [], needsReference: false }, /reference/],
    [{ references: [{ title: "T", publisher: "", year: "", url: "" }] }, /title and a publisher/],
    [{ references: [{ title: "T", publisher: "P", year: "", url: "http://x" }] }, /https/],
    [{ credit: "someone" as "username" }, /credit/],
    [{ topic: "made-up-topic" }, /topic/],
    [{ location: "uk" }, /Location/],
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
      stem: "A 20-year-old has wheeze. What next?",
      tags: ["respiratory", "asthma", "acute-care"],
      difficulty_estimate: 3,
      original_work: true,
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

describe("optional fields", () => {
  it("accepts no main topic, exam or location", () => {
    const input = valid({ topic: "", exam: "", location: "" });
    expect(submissionProblems(input, topics)).toEqual([]);
  });

  it("leaves out empty exam and location, and still passes the schema", () => {
    const q = buildQuestion(valid({ exam: "", location: "" }), "question-abc123");
    expect("exam" in q).toBe(false);
    expect("location" in q).toBe(false);
    expect(schemaProblems(q, validate)).toEqual([]);
  });

  it("keeps other tags when there's no main topic", () => {
    expect(buildQuestion(valid({ topic: "", extraTags: "asthma" }), "question-abc123").tags).toEqual(["asthma"]);
  });

  it("tags a question with no tags at all as general", () => {
    const q = buildQuestion(valid({ topic: "", extraTags: "" }), "question-abc123");
    expect(q.tags).toEqual(["general"]);
    expect(schemaProblems(q, validate)).toEqual([]);
  });

  it("round-trips anonymous credit", () => {
    const q = buildQuestion(valid({ author: "Anonymous", credit: "anonymous" }), "question-abc123");
    expect(questionToInput(q).credit).toBe("anonymous");
  });
});

describe("image", () => {
  const image = {
    url: "https://abc.supabase.co/storage/v1/object/public/question-images/11111111-1111-1111-1111-111111111111/abcdefghijklmnop.png",
    alt: "  Chest X-ray  ",
  };

  it("is kept with a trimmed description, passes the schema and round-trips", () => {
    const q = buildQuestion(valid({ image }), "question-abc123");
    expect(q.image).toEqual({ url: image.url, alt: "Chest X-ray" });
    expect(schemaProblems(q, validate)).toEqual([]);
    expect(questionToInput(q).image).toEqual(q.image);
  });

  it("needs a description", () => {
    expect(submissionProblems(valid({ image: { ...image, alt: " " } }), topics).join()).toMatch(/Describe the image/);
  });

  it("is left out when there isn't one", () => {
    expect("image" in buildQuestion(valid({ image: null }), "question-abc123")).toBe(false);
  });
});

describe("explanation placeholders (18.2)", () => {
  it("rejects placeholders for options that don't exist, and unfilled blanks", () => {
    expect(submissionProblems(valid({ explanation: "Answer \\answerE is wrong." }), topics)).toEqual([
      "The explanation refers to \\answerE, but there is no option E.",
    ]);
    expect(submissionProblems(valid({ explanation: "Answer \\correct is correct because ______" }), topics)).toEqual([
      "Fill in the blanks (______) in the explanation.",
    ]);
  });

  it("keeps placeholders pointing at the same option when options are sorted on save", () => {
    const q = buildQuestion(
      valid({
        explanation: "\\correct is right. \\answerA is wrong.",
        options: { A: "Zinc", B: "Apple", C: "Kiwi", D: "Mango", E: "" },
      }),
      "respiratory-abc123",
    );
    expect(q.options).toEqual({ A: "Apple", B: "Kiwi", C: "Mango", D: "Zinc" });
    expect(q.answer).toBe("A");
    expect(q.explanation).toBe("\\correct is right. \\answerD is wrong.");
  });
});
