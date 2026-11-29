import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import type { ValidateFunction } from "ajv";
import { loadQuestionsFromDir, REPO_ROOT } from "./load";
import { compileQuestionSchema, isQuestionFilename, parseQuestionFile, splitFrontMatter } from "./parse";
import { tagCounts } from "./tags";
import {
  firstTagOf,
  nextInTopic,
  practicePreselect,
  practiceSections,
  questionsForTopic,
  tagsOf,
  tagSummaries,
  topTagSummaries,
} from "./topics";
import { optionEntries, type Question } from "./types";

describe("the real question bank", () => {
  let questions: Question[];
  beforeAll(async () => {
    questions = await loadQuestionsFromDir();
  });

  it("loads every question file (the 20 seed questions plus any exported from the site)", async () => {
    const files = (await readdir(path.join(REPO_ROOT, "questions"))).filter(isQuestionFilename);
    expect(questions).toHaveLength(files.length);
    expect(questions.filter((q) => q.author === "claude-draft")).toHaveLength(20);
  });

  it("has unique ids", () => {
    expect(new Set(questions.map((q) => q.id)).size).toBe(questions.length);
  });

  it("keeps the CLAUDE.md status on Claude's seed questions (a site edit may drop the legacy field, never change it)", () => {
    const seeds = questions.filter((q) => q.author === "claude-draft");
    expect(seeds.every((q) => q.status === undefined || q.status === "draft-needs-clinical-review")).toBe(true);
    expect(seeds.filter((q) => q.status === "draft-needs-clinical-review").length).toBeGreaterThan(0);
  });

  it("counts every tag to match its question list (20.2)", () => {
    const counts = tagCounts(questions);
    for (const c of counts) expect(c.count).toBe(questionsForTopic(questions, c.tag).length);
    // Every tag on every question is counted exactly once.
    expect(counts.reduce((sum, c) => sum + c.count, 0)).toBe(questions.reduce((sum, q) => sum + q.tags.length, 0));
    expect(counts.find((c) => c.tag === "prescribing")?.count).toBe(
      questions.filter((q) => q.tags.includes("prescribing")).length,
    );
  });
});

describe("tags instead of specialties (23.2)", () => {
  const counts = [
    { tag: "prescribing", count: 9 },
    { tag: "needs-reference", count: 7 },
    { tag: "investigations", count: 3 },
    { tag: "anticoagulation", count: 4 },
    { tag: "diabetes", count: 3 },
    { tag: "asthma", count: 1 },
  ];

  it("lists every tag except automatic ones, most used first, then by name", () => {
    expect(tagSummaries(counts).map((t) => t.tag)).toEqual([
      "prescribing",
      "anticoagulation",
      "diabetes",
      "investigations",
      "asthma",
    ]);
    expect(tagSummaries(counts)[0]).toEqual({ tag: "prescribing", label: "Prescribing", total: 9 });
  });

  it("shows the most used tags on the Topics page, up to the limit", () => {
    expect(topTagSummaries(counts, 2).map((t) => t.tag)).toEqual(["prescribing", "anticoagulation"]);
    // A tag on a single question still appears when there's room.
    expect(topTagSummaries(counts).map((t) => t.tag)).toContain("asthma");
  });

  it("gives the real bank a list of tags with no fixed specialties", async () => {
    const bank = await loadQuestionsFromDir();
    const tags = topTagSummaries(tagCounts(bank));
    expect(tags.length).toBeGreaterThan(0);
    for (const t of tags) expect(t.total).toBe(questionsForTopic(bank, t.tag).length);
  });
});

describe("practiceSections (20.8, 23.2)", () => {
  const counts = [
    { tag: "respiratory", count: 4 },
    { tag: "drug-interactions", count: 3 },
    { tag: "bronchiolitis", count: 1 },
    { tag: "needs-reference", count: 2 },
  ];

  it("puts followed tags first, in follow order, then the most used, then the rest under More tags", () => {
    const s = practiceSections(counts, ["bronchiolitis", "respiratory", "not-in-bank"], 1);
    expect(s.yourTags.map((t) => t.tag)).toEqual(["bronchiolitis", "respiratory"]);
    expect(s.yourTags[1]).toEqual({ tag: "respiratory", label: "Respiratory", total: 4 });
    expect(s.topTags.map((t) => t.tag)).toEqual(["drug-interactions"]);
    expect(s.moreTags).toEqual([]);
  });

  it("offers every tag somewhere, exactly once, without automatic tags", () => {
    const s = practiceSections(counts, [], 2);
    expect(s.yourTags).toEqual([]);
    expect(s.topTags.map((t) => t.tag)).toEqual(["respiratory", "drug-interactions"]);
    expect(s.moreTags.map((t) => t.tag)).toEqual(["bronchiolitis"]);
  });
});

describe("practicePreselect (20.5)", () => {
  const counts = [
    { tag: "respiratory", count: 4 },
    { tag: "bronchiolitis", count: 1 },
    { tag: "needs-reference", count: 1 },
  ];

  it("ticks any tag in the bank, wherever its box is", () => {
    expect(practicePreselect("respiratory", counts)).toEqual({ tag: "respiratory", label: "Respiratory", total: 4 });
    expect(practicePreselect("bronchiolitis", counts)).toMatchObject({ tag: "bronchiolitis", total: 1 });
  });

  it("ignores unknown, missing and automatic tags", () => {
    expect(practicePreselect("made-up", counts)).toBeNull();
    expect(practicePreselect(undefined, counts)).toBeNull();
    expect(practicePreselect("needs-reference", counts)).toBeNull();
  });
});

describe("tagsOf and firstTagOf", () => {
  it("lists a question's tags as written, without needs-reference", () => {
    const q = { id: "x", tags: ["asthma", "needs-reference", "paediatrics", "respiratory"] } as Question;
    expect(tagsOf(q)).toEqual([
      { tag: "asthma", label: "Asthma" },
      { tag: "paediatrics", label: "Paediatrics" },
      { tag: "respiratory", label: "Respiratory" },
    ]);
    expect(firstTagOf(q)).toEqual({ tag: "asthma", label: "Asthma" });
    expect(firstTagOf({ id: "y", tags: ["needs-reference"] } as Question)).toBeUndefined();
  });
});

describe("parseQuestionFile", () => {
  let validate: ValidateFunction;
  let validText: string;
  const filename = "resp-pe-investigation-001.md";

  beforeAll(async () => {
    validate = compileQuestionSchema(
      JSON.parse(await readFile(path.join(REPO_ROOT, "schema", "question.schema.json"), "utf8")),
    );
    validText = await readFile(path.join(REPO_ROOT, "questions", filename), "utf8");
  });

  it("parses a valid file", () => {
    const q = parseQuestionFile(filename, validText, validate);
    expect(q.id).toBe("resp-pe-investigation-001");
    expect(optionEntries(q).map(([letter]) => letter)).toEqual(["A", "B", "C", "D", "E"]);
  });

  it("rejects a file without front matter", () => {
    expect(() => parseQuestionFile(filename, "just text", validate)).toThrow(/no YAML front matter/);
  });

  it("rejects a filename that does not match the id", () => {
    expect(() => parseQuestionFile("other-name.md", validText, validate)).toThrow(/does not match the filename/);
  });

  it("rejects a schema violation", () => {
    const broken = validText.replace("original_work: true", "original_work: false");
    expect(() => parseQuestionFile(filename, broken, validate)).toThrow(/original_work/);
  });

  it("rejects an answer that is not an option", () => {
    const fourOptions = validText.replace(/\n {2}E: .*\n/, "\n").replace("answer: B", "answer: E");
    expect(() => parseQuestionFile(filename, fourOptions, validate)).toThrow(/not one of the options/);
  });
});

describe("loadQuestionsFromDir", () => {
  let dir: string | undefined;
  afterEach(async () => {
    if (dir) await rm(dir, { recursive: true, force: true });
    dir = undefined;
  });

  it("fails with a clear message listing the bad file", async () => {
    dir = await mkdtemp(path.join(tmpdir(), "lm-questions-"));
    await writeFile(path.join(dir, "bad-question-001.md"), "---\nid: bad-question-001\n---\n");
    await writeFile(path.join(dir, "_template.md"), "ignored");
    await expect(loadQuestionsFromDir(dir)).rejects.toThrow(/bad-question-001\.md/);
  });
});

describe("helpers", () => {
  it("skips non-question files", () => {
    expect(isQuestionFilename("_template.md")).toBe(false);
    expect(isQuestionFilename("LICENSE.md")).toBe(false);
    expect(isQuestionFilename("README.md")).toBe(false);
    expect(isQuestionFilename("notes.txt")).toBe(false);
    expect(isQuestionFilename("cardio-af-001.md")).toBe(true);
  });

  it("splits front matter from the body", () => {
    expect(splitFrontMatter("---\na: 1\n---\nbody")).toEqual({ frontMatter: "a: 1", body: "body" });
    expect(splitFrontMatter("---\na: 1\n---")).toEqual({ frontMatter: "a: 1", body: "" });
    expect(splitFrontMatter("no front matter")).toBeNull();
  });

  it("finds the next question in a topic", () => {
    const make = (id: string): Question => ({ id, tags: ["respiratory"] }) as Question;
    const qs = [make("b"), make("a"), make("c")];
    expect(nextInTopic(qs, "respiratory", "a")?.id).toBe("b");
    expect(nextInTopic(qs, "respiratory", "c")).toBeNull();
    expect(nextInTopic(qs, "respiratory", "missing")).toBeNull();
  });
});
