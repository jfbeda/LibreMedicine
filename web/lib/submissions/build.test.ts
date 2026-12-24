import { beforeAll, describe, expect, it } from "vitest";
import type { ValidateFunction } from "ajv";
import { loadQuestionValidator } from "@/lib/questions/load";
import { seededRandom } from "@/lib/practice/select";
import { newImageInput, type ImageInput } from "@/lib/images/credit";
import {
  buildQuestion,
  generateQuestionId,
  parseTags,
  questionToInput,
  schemaProblems,
  submissionProblems,
  type SubmissionInput,
} from "./build";

const valid = (over: Partial<SubmissionInput> = {}): SubmissionInput => ({
  tags: ["respiratory", "asthma", "acute-care"],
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
    expect(submissionProblems(valid())).toEqual([]);
  });

  it.each([
    [{ stem: "  " }, /stem/],
    [{ options: { A: "1", B: "2", C: "3" } }, /four options/],
    [{ options: { A: "1", B: "2", C: "", D: "4", E: "5" } }, /without gaps/],
    [{ answer: "E" }, /correct answer/],
    [{ explanation: "" }, /Write the explanation/],
    [{ difficulty: "7" }, /difficulty/],
    [{ references: [], needsReference: false }, /reference/],
    [{ references: [{ title: "", publisher: "P", year: "", url: "" }] }, /title or a link/],
    [{ references: [{ title: "", publisher: "", year: "2024", url: "" }] }, /title or a link/],
    [{ references: [{ title: "T", publisher: "P", year: "", url: "http://x" }] }, /https/],
    [{ credit: "someone" as "username" }, /credit/],
    [{ tags: [] }, /at least one tag/],
    [{ tags: ["a", "b", "c", "d", "e", "f"] }, /at most 5 tags/],
    [{ tags: ["needs-reference"] }, /at least one tag/],
    [{ tags: ["x".repeat(36)] }, /under 36 characters/],
    [{ location: "uk" }, /Location/],
    [{ originalWork: false }, /original work/],
  ] as [Partial<SubmissionInput>, RegExp][])("flags %j", (over, pattern) => {
    expect(submissionProblems(valid(over)).join(" ")).toMatch(pattern);
  });
});

describe("no explanation when every wrong option is explained (36.8)", () => {
  const reasons = { A: "Not one.", C: "Not three.", D: "Not four." };

  it("accepts an empty explanation, and the saved question passes the schema", () => {
    const input = valid({ explanation: "  ", optionExplanations: reasons });
    expect(submissionProblems(input)).toEqual([]);
    const q = buildQuestion(input, "respiratory-abc123");
    expect(q.explanation).toBe("");
    expect(schemaProblems(q, validate)).toEqual([]);
  });

  it("still needs the explanation if a wrong option has no reason", () => {
    const input = valid({ explanation: "", optionExplanations: { A: "Not one.", C: "Not three." } });
    expect(submissionProblems(input)).toEqual([
      "Write the explanation, or say why each wrong option is wrong in the boxes under the options.",
    ]);
  });

  it("doesn't count the correct option's reason as a wrong option's", () => {
    const input = valid({ explanation: "", optionExplanations: { B: "Two is right.", C: "x", D: "y" } });
    expect(submissionProblems(input).join()).toMatch(/Write the explanation/);
  });
});

describe("optional reference title and publisher (19.3)", () => {
  const ref = (r: Partial<SubmissionInput["references"][number]>) => ({ title: "", publisher: "", year: "", url: "", ...r });

  it("accepts a reference with only a title, or only a link, and both pass the schema", () => {
    for (const r of [ref({ title: "Some guideline" }), ref({ url: "https://example.org/guide" })]) {
      const input = valid({ references: [r] });
      expect(submissionProblems(input)).toEqual([]);
      const q = buildQuestion(input, "respiratory-abc123");
      expect(q.references).toHaveLength(1);
      expect(q.tags).not.toContain("needs-reference");
      expect(schemaProblems(q, validate)).toEqual([]);
    }
  });

  it("stores only the parts given", () => {
    const q = buildQuestion(valid({ references: [ref({ url: " https://example.org/guide " })] }), "respiratory-abc123");
    expect(q.references).toEqual([{ url: "https://example.org/guide" }]);
  });

  it("ignores a completely empty row", () => {
    const input = valid({ references: [ref({ title: "Some guideline" }), ref({})] });
    expect(submissionProblems(input)).toEqual([]);
    expect(buildQuestion(input, "respiratory-abc123").references).toEqual([{ title: "Some guideline" }]);
  });

  it("still tags needs-reference when no usable reference is left", () => {
    const q = buildQuestion(valid({ references: [ref({})], needsReference: true }), "respiratory-abc123");
    expect(q.references).toEqual([]);
    expect(q.tags).toContain("needs-reference");
  });

  it("the schema refuses a stored reference with neither title nor url", () => {
    const q = buildQuestion(valid(), "respiratory-abc123");
    expect(schemaProblems({ ...q, references: [{ publisher: "NICE", year: 2024 }] }, validate)).not.toEqual([]);
  });

  it("round-trips a link-only reference through the edit form", () => {
    const q = buildQuestion(valid({ references: [ref({ url: "https://example.org/guide" })] }), "respiratory-abc123");
    const back = questionToInput(q);
    expect(back.references).toEqual([ref({ url: "https://example.org/guide", quote: "", points: [] })]);
    expect(buildQuestion({ ...back, originalWork: true }, q.id)).toEqual(q);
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

  it("writes a new question without a difficulty estimate (24.3)", () => {
    const input = valid({ difficulty: undefined });
    expect(submissionProblems(input)).toEqual([]);
    const q = buildQuestion(input, "respiratory-abc123");
    expect(q).not.toHaveProperty("difficulty_estimate");
    expect(schemaProblems(q, validate)).toEqual([]);
    expect(questionToInput(q)).not.toHaveProperty("difficulty");
    expect(buildQuestion({ ...questionToInput(q), originalWork: true }, q.id)).toEqual(q);
  });

  it("keeps an existing difficulty estimate through an edit (24.3)", () => {
    const q = buildQuestion(valid({ difficulty: "4" }), "respiratory-abc123");
    expect(q.difficulty_estimate).toBe(4);
    const edited = buildQuestion({ ...questionToInput(q), stem: "Changed?", originalWork: true }, q.id);
    expect(edited.difficulty_estimate).toBe(4);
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
    expect(generateQuestionId(undefined, seededRandom(7))).toMatch(/^question-[a-z0-9]{6}$/);
  });
});

describe("questionToInput", () => {
  it("round-trips through buildQuestion (after re-confirming originality)", () => {
    const q = buildQuestion(valid(), "respiratory-abc123");
    const back = questionToInput(q);
    expect(back.originalWork).toBe(false);
    expect(buildQuestion({ ...back, originalWork: true }, q.id)).toEqual(q);
  });

  it("puts the boxes in alphabetical order even if the stored question isn't (39.5)", () => {
    const q = buildQuestion(valid(), "respiratory-abc123");
    // A stored question with its options out of order, as an old version might be.
    const unsorted = {
      ...q,
      options: { A: "Zinc", B: "Adrenaline", C: "Magnesium" },
      answer: "B" as const,
      explanation: "\\correct first; not \\answerA.",
      option_explanations: { A: "Zinc is wrong.", C: "Magnesium is wrong." },
    };
    const back = questionToInput(unsorted);
    expect([back.options.A, back.options.B, back.options.C]).toEqual(["Adrenaline", "Magnesium", "Zinc"]);
    expect(back.answer).toBe("A");
    expect(back.optionExplanations).toMatchObject({ B: "Magnesium is wrong.", C: "Zinc is wrong." });
    expect(back.explanation).toBe("\\correct first; not \\answer3.");
  });

  it("restores the needs-reference tick", () => {
    const q = buildQuestion(valid({ references: [], needsReference: true }), "respiratory-abc123");
    const back = questionToInput(q);
    expect(back.needsReference).toBe(true);
    expect(back.tags).not.toContain("needs-reference");
  });

  it("shows an existing question's current tags, without needs-reference", () => {
    const q = { ...buildQuestion(valid({ references: [], needsReference: true }), "x-abc123") };
    expect(q.tags).toEqual(["respiratory", "asthma", "acute-care", "needs-reference"]);
    expect(questionToInput(q).tags).toEqual(["respiratory", "asthma", "acute-care"]);
  });

  it("keeps an old 'general' tag as an ordinary tag the editor can remove", () => {
    const q = { ...buildQuestion(valid(), "x-abc123"), tags: ["general"] };
    expect(questionToInput(q).tags).toEqual(["general"]);
  });
});

describe("tags (20.1)", () => {
  it("normalises, removes duplicates and drops needs-reference typed by hand", () => {
    const q = buildQuestion(valid({ tags: ["Heart Failure", "heart-failure", "needs-reference", "ECG"] }), "x-abc123");
    expect(q.tags).toEqual(["heart-failure", "ecg"]);
  });

  it("allows up to 5 tags, plus the automatic needs-reference", () => {
    const tags = ["a", "b", "c", "d", "e"];
    const input = valid({ tags, references: [], needsReference: true });
    expect(submissionProblems(input)).toEqual([]);
    const q = buildQuestion(input, "a-abc123");
    expect(q.tags).toEqual([...tags, "needs-reference"]);
    expect(schemaProblems(q, validate)).toEqual([]);
  });

  it("counts tags after cleaning, so duplicates don't use up the limit", () => {
    expect(submissionProblems(valid({ tags: ["a", "A", "b", "c", "d", "e"] }))).toEqual([]);
  });
});

describe("optional fields", () => {
  it("accepts no exam or location", () => {
    const input = valid({ exam: "", location: "" });
    expect(submissionProblems(input)).toEqual([]);
  });

  it("leaves out empty exam and location, and still passes the schema", () => {
    const q = buildQuestion(valid({ exam: "", location: "" }), "question-abc123");
    expect("exam" in q).toBe(false);
    expect("location" in q).toBe(false);
    expect(schemaProblems(q, validate)).toEqual([]);
  });

  it("round-trips anonymous credit", () => {
    const q = buildQuestion(valid({ author: "Anonymous", credit: "anonymous" }), "question-abc123");
    expect(questionToInput(q).credit).toBe("anonymous");
  });
});

describe("image (with credits, 21.3)", () => {
  const url =
    "https://abc.supabase.co/storage/v1/object/public/question-images/11111111-1111-1111-1111-111111111111/abcdefghijklmnop.png";
  const own: ImageInput = {
    ...newImageInput(url),
    source: "own-work",
    ownWorkConfirmed: true,
    privacyConfirmed: true,
  };
  const external: ImageInput = {
    ...newImageInput(url),
    source: "external",
    author: " Jane Doe ",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Example.jpg",
    licence: "CC-BY-SA-3.0",
    changes: "cropped",
    privacyConfirmed: true,
  };

  it("stores an own-work image as CC BY-SA 4.0, credited as the server says, and passes the schema", () => {
    const q = buildQuestion(valid({ image: own, imageAuthor: "jdoe" }), "question-abc123");
    expect(q.image).toEqual({
      url,
      source: "own-work",
      author: "jdoe",
      licence: "CC-BY-SA-4.0",
      privacy_confirmed: true,
    });
    expect(schemaProblems(q, validate)).toEqual([]);
  });

  it("credits an own-work image to the question's author when no image author is set", () => {
    expect(buildQuestion(valid({ image: own }), "question-abc123").image).toMatchObject({ author: "Dr Example" });
  });

  it("stores someone else's image with its source, licence and changes, and passes the schema", () => {
    const q = buildQuestion(valid({ image: external }), "question-abc123");
    expect(q.image).toEqual({
      url,
      source: "external",
      author: "Jane Doe",
      licence: "CC-BY-SA-3.0",
      source_url: "https://commons.wikimedia.org/wiki/File:Example.jpg",
      changes: "cropped",
      privacy_confirmed: true,
    });
    expect(schemaProblems(q, validate)).toEqual([]);
  });

  it("round-trips through the edit form with its confirmations ticked", () => {
    for (const image of [own, external]) {
      const q = buildQuestion(valid({ image, imageAuthor: "jdoe" }), "question-abc123");
      const back = questionToInput(q);
      expect(back.image?.privacyConfirmed).toBe(true);
      expect(submissionProblems({ ...back, originalWork: true })).toEqual([]);
      expect(buildQuestion({ ...back, originalWork: true, imageAuthor: "jdoe" }, q.id)).toEqual(q);
    }
  });

  it("drops an old image description when the question is saved again (24.4)", () => {
    const q = buildQuestion(valid({ image: own, imageAuthor: "jdoe" }), "question-abc123");
    const old = { ...q, image: { ...q.image!, alt: "Chest X-ray showing the answer" } };
    expect(schemaProblems(old, validate)).toEqual([]);
    const saved = buildQuestion({ ...questionToInput(old), originalWork: true, imageAuthor: "jdoe" }, q.id);
    expect(saved.image).not.toHaveProperty("alt");
  });

  it.each([
    [{ source: "" as const }, /made the image yourself/],
    [{ privacyConfirmed: false }, /identify a patient/],
    [{ source: "own-work" as const, ownWorkConfirmed: false }, /own work/],
    [{ author: "" }, /who made the image/],
    [{ sourceUrl: "http://example.org/x" }, /source page/],
    [{ licence: "CC-BY-NC-4.0" }, /licence from the list/],
  ] as [Partial<ImageInput>, RegExp][])("refuses an image with %j", (change, pattern) => {
    expect(submissionProblems(valid({ image: { ...external, ...change } })).join(" ")).toMatch(pattern);
  });

  it("asks for a credit when editing a question whose image was saved without one", () => {
    const q = { ...buildQuestion(valid(), "question-abc123"), image: { url, alt: "Old", credit_missing: true as const } };
    const back = questionToInput(q);
    expect(back.image?.source).toBe("");
    expect(submissionProblems({ ...back, originalWork: true }).join(" ")).toMatch(/made the image yourself/);
  });

  it("is left out when there isn't one", () => {
    expect("image" in buildQuestion(valid({ image: null }), "question-abc123")).toBe(false);
  });
});

describe("explanation placeholders (18.2, box numbers from 19.2)", () => {
  it("rejects placeholders for options that don't exist, and unfilled blanks", () => {
    expect(submissionProblems(valid({ explanation: "Answer \\answer5 is wrong." }))).toEqual([
      "The explanation refers to \\answer5, but option 5 is empty.",
    ]);
    expect(submissionProblems(valid({ explanation: "\\correct is correct because ______" }))).toEqual([
      "Fill in the blanks (______) in the explanation.",
    ]);
  });

  it("keeps placeholders pointing at the same option when options are sorted on save", () => {
    const q = buildQuestion(
      valid({
        explanation: "\\correct is right. \\answer1 is wrong.",
        options: { A: "Zinc", B: "Apple", C: "Kiwi", D: "Mango", E: "" },
      }),
      "respiratory-abc123",
    );
    expect(q.options).toEqual({ A: "Apple", B: "Kiwi", C: "Mango", D: "Zinc" });
    expect(q.answer).toBe("A");
    // Box 1 held "Zinc", which is option D once sorted.
    expect(q.explanation).toBe("\\correct is right. \\answerD is wrong.");
  });

  it("shows box numbers when editing an existing question, and saves letters that follow the options", () => {
    const saved = buildQuestion(
      valid({
        explanation: "\\correct is right. \\answer4 is wrong.",
        options: { A: "Apple", B: "Kiwi", C: "Mango", D: "Zinc", E: "" },
        answer: "A",
      }),
      "respiratory-abc123",
    );
    expect(saved.explanation).toBe("\\correct is right. \\answerD is wrong.");

    const form = questionToInput(saved);
    expect(form.explanation).toBe("\\correct is right. \\answer4 is wrong.");

    // The editor renames "Zinc" (box 4) to "Banana", which sorts to B.
    const edited = buildQuestion(
      { ...form, options: { ...form.options, D: "Banana" }, originalWork: true },
      saved.id,
    );
    expect(edited.options).toEqual({ A: "Apple", B: "Banana", C: "Kiwi", D: "Mango" });
    expect(edited.explanation).toBe("\\correct is right. \\answerB is wrong.");
  });

  it("rejects letter placeholders in the editor", () => {
    expect(submissionProblems(valid({ explanation: "\\answerA is wrong." })).join()).toContain(
      "\\answer1 to \\answer5",
    );
  });
});

describe("a reason for each option (26.5)", () => {
  // Boxes: 1 Zebra, 2 Apple (correct), 3 Mango, 4 Kiwi. Students see A Apple, B Kiwi, C Mango, D Zebra.
  const withReasons = (reasons: Partial<Record<"A" | "B" | "C" | "D" | "E", string>>) =>
    valid({
      options: { A: "Zebra", B: "Apple", C: "Mango", D: "Kiwi", E: "" },
      answer: "B",
      optionExplanations: reasons,
    });

  it("moves each reason with its option when options are sorted, re-lettering placeholders", () => {
    const q = buildQuestion(withReasons({ A: "Not \\answer1, because \\correct.", B: "Right: \\answer2.", C: "  " }), "x-1");
    expect(q.options).toEqual({ A: "Apple", B: "Kiwi", C: "Mango", D: "Zebra" });
    expect(q.answer).toBe("A");
    expect(q.option_explanations).toEqual({ A: "Right: \\answerA.", D: "Not \\answerD, because \\correct." });
    expect(schemaProblems(q, validate)).toEqual([]);
  });

  it("leaves the field out when no reason is given, so old-style questions are unchanged", () => {
    expect(buildQuestion(valid(), "x-1")).not.toHaveProperty("option_explanations");
    expect(buildQuestion(withReasons({ A: "", B: " " }), "x-1")).not.toHaveProperty("option_explanations");
  });

  it("drops a reason left in an empty option box", () => {
    const q = buildQuestion(withReasons({ A: "Fine", E: "No option 5" }), "x-1");
    expect(q.option_explanations).toEqual({ D: "Fine" });
  });

  it("checks blanks and placeholders in each reason, naming the box", () => {
    expect(submissionProblems(withReasons({ A: "Because ______" }))).toContain(
      "Fill in the blanks (______) in option 1's reason.",
    );
    expect(submissionProblems(withReasons({ C: "See \\answer5." })).join(" ")).toMatch(
      /Option 3's reason refers to \\answer5, but option 5 is empty/,
    );
    expect(submissionProblems(withReasons({ E: "\\answer9 ignored, no option 5" }))).toEqual([]);
  });

  it("round-trips through the edit form in box numbers", () => {
    const q = buildQuestion(withReasons({ A: "Not \\answer1.", B: "\\correct is right." }), "x-1");
    const input = questionToInput(q);
    expect(input.optionExplanations).toEqual({ A: "\\correct is right.", B: "", C: "", D: "Not \\answer4.", E: "" });
    expect(buildQuestion(input, "x-1")).toEqual(q);
  });
});

describe("citations (26.6)", () => {
  const ref = (title: string) => ({ title, publisher: "", year: "", url: "" });
  const empty = ref("");

  it("accepts citations of filled reference boxes", () => {
    const input = valid({ explanation: "See \\cite{1,2}.", references: [ref("One"), ref("Two")] });
    expect(submissionProblems(input)).toEqual([]);
  });

  it("reports citations of missing or empty boxes, and typos, in the explanation and reasons", () => {
    const input = valid({
      explanation: "See \\cite{3} and \\cite{2} and \\cite{x}.",
      references: [ref("One"), empty],
      optionExplanations: { A: "As \\cite{5} says." },
    });
    const problems = submissionProblems(input).join("\n");
    expect(problems).toMatch(/The explanation cites reference 3, but there are only 2 references/);
    expect(problems).toMatch(/The explanation cites reference 2, but it's empty/);
    expect(problems).toMatch(/isn't a citation/);
    expect(problems).toMatch(/Option 1's reason cites reference 5/);
  });

  it("keeps citations pointing at the same source when an empty box is dropped on save", () => {
    const input = valid({
      explanation: "First \\cite{1}, third \\cite{3}, both \\cite{1,3}.",
      references: [ref("One"), empty, ref("Three")],
      optionExplanations: { B: "Per \\cite{3}." },
    });
    const q = buildQuestion(input, "x-1");
    expect(q.references.map((r) => r.title)).toEqual(["One", "Three"]);
    expect(q.explanation).toBe("First \\cite{1}, third \\cite{2}, both \\cite{1,2}.");
    expect(q.option_explanations).toEqual({ D: "Per \\cite{2}." }); // option "Two" sorts to D
    expect(schemaProblems(q, validate)).toEqual([]);
  });

  it("round-trips through the edit form unchanged", () => {
    const q = buildQuestion(valid({ explanation: "X \\cite{1}.", references: [ref("One")] }), "x-1");
    expect(buildQuestion(questionToInput(q), "x-1")).toEqual(q);
  });
});

describe("the sentence being cited (41.5)", () => {
  const ref = (r: Partial<SubmissionInput["references"][number]>) => ({ title: "", publisher: "", year: "", url: "", ...r });
  let validate: ValidateFunction;
  beforeAll(async () => {
    validate = await loadQuestionValidator();
  });

  it("is stored tidied (one line, trimmed), passes the schema and comes back in the editor", () => {
    const input = valid({
      references: [ref({ title: "Some guideline", quote: "  Give adrenaline\nfirst.  " })],
    });
    expect(submissionProblems(input)).toEqual([]);
    const q = buildQuestion(input, "respiratory-abc123");
    expect(q.references).toEqual([{ title: "Some guideline", quote: "Give adrenaline first." }]);
    expect(schemaProblems(q, validate)).toEqual([]);
    expect(questionToInput(q).references[0].quote).toBe("Give adrenaline first.");
  });

  it("is left out when empty", () => {
    const q = buildQuestion(valid({ references: [ref({ title: "T", quote: "   " })] }), "respiratory-abc123");
    expect(q.references).toEqual([{ title: "T" }]);
  });

  it("still needs a title or a link, and isn't too long", () => {
    expect(submissionProblems(valid({ references: [ref({ quote: "A sentence." })] }))).toContain(
      "Each reference needs a title or a link.",
    );
    expect(submissionProblems(valid({ references: [ref({ title: "T", quote: "x".repeat(1001) })] })).join(" ")).toMatch(
      /up to 1000 characters/,
    );
  });
});

describe("no practical limit on references (41.8)", () => {
  const ref = (n: number) => ({ title: `Guideline ${n}`, publisher: "", year: "", url: "" });
  let validate: ValidateFunction;
  beforeAll(async () => {
    validate = await loadQuestionValidator();
  });

  it("accepts more than 5 references, cited past 9, and the schema agrees", () => {
    const references = Array.from({ length: 12 }, (_, i) => ref(i + 1));
    const input = valid({ references, explanation: "See \\cite{12} and \\cite{6, 11}." });
    expect(submissionProblems(input)).toEqual([]);
    const q = buildQuestion(input, "respiratory-abc123");
    expect(q.references).toHaveLength(12);
    expect(schemaProblems(q, validate)).toEqual([]);
  });

  it("stops at the ceiling", () => {
    const references = Array.from({ length: 51 }, (_, i) => ref(i + 1));
    expect(submissionProblems(valid({ references }))).toContain("A question can have up to 50 references.");
  });
});

describe("points of a reference, such as NICE recommendation 1.3.4 (47.1)", () => {
  const ref = (r: Partial<SubmissionInput["references"][number]>) => ({ title: "", publisher: "", year: "", url: "", ...r });
  let validate: ValidateFunction;
  beforeAll(async () => {
    validate = await loadQuestionValidator();
  });

  it("are stored tidied, pass the schema and come back in the editor", () => {
    const input = valid({
      explanation: "Offer it first \\cite[1.3.4]{1}.",
      references: [
        ref({
          title: "Some guideline",
          points: [
            { label: " 1.3.4 ", text: "  Offer it\nfirst.  " },
            { label: "", text: "" },
          ],
        }),
      ],
    });
    expect(submissionProblems(input)).toEqual([]);
    const q = buildQuestion(input, "respiratory-abc123");
    expect(q.references).toEqual([{ title: "Some guideline", points: [{ label: "1.3.4", text: "Offer it first." }] }]);
    expect(schemaProblems(q, validate)).toEqual([]);
    expect(questionToInput(q).references[0].points).toEqual([{ label: "1.3.4", text: "Offer it first." }]);
  });

  it("are left out when there are none", () => {
    const q = buildQuestion(valid({ references: [ref({ title: "T", points: [] })] }), "respiratory-abc123");
    expect(q.references).toEqual([{ title: "T" }]);
  });

  it("need a label and what it says, with labels that differ", () => {
    const problems = (points: { label: string; text: string }[]) =>
      submissionProblems(valid({ references: [ref({ title: "T", points })] }));
    expect(problems([{ label: "", text: "Offer it." }])).toContain("Reference 1: give each point its number, such as 1.3.4.");
    expect(problems([{ label: "1.3.4", text: " " }])).toContain("Reference 1: paste what 1.3.4 says, or remove that point.");
    expect(
      problems([
        { label: "1.3.4", text: "One." },
        { label: " 1.3.4", text: "Two." },
      ]),
    ).toContain("Reference 1 has 1.3.4 more than once.");
    expect(problems([{ label: "1.3.4", text: "x".repeat(1001) }]).join(" ")).toMatch(/up to 1000 characters/);
  });

  it("count as something typed, so a row with only points still needs a title or a link", () => {
    expect(submissionProblems(valid({ references: [ref({ points: [{ label: "1.3.4", text: "Offer it." }] })] }))).toContain(
      "Each reference needs a title or a link.",
    );
  });
});
