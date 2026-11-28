import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import type { ValidateFunction } from "ajv";
import { loadQuestionsFromDir, REPO_ROOT } from "./load";
import { compileQuestionSchema, isQuestionFilename, parseQuestionFile, splitFrontMatter } from "./parse";
import { tagCounts } from "./tags";
import {
  FEATURED_TAGS,
  featuredSummaries,
  nextInTopic,
  practicePreselect,
  practiceSections,
  questionsForTopic,
  tagsOf,
  TOP_TAGS_MIN_COUNT,
  topicSections,
  topTagSummaries,
} from "./topics";
import { optionEntries, type Question } from "./types";

describe("the real question bank", () => {
  let questions: Question[];
  beforeAll(async () => {
    questions = await loadQuestionsFromDir();
  });

  it("loads all 20 seed questions", () => {
    expect(questions).toHaveLength(20);
  });

  it("has unique ids", () => {
    expect(new Set(questions.map((q) => q.id)).size).toBe(questions.length);
  });

  it("puts every question in at least one featured specialty", () => {
    const topicTags = FEATURED_TAGS.map((t) => t.tag);
    const orphans = questions.filter((q) => !q.tags.some((tag) => topicTags.includes(tag))).map((q) => q.id);
    expect(orphans).toEqual([]);
  });

  it("keeps the CLAUDE.md status on every seed question Claude wrote", () => {
    expect(questions.every((q) => q.status === "draft-needs-clinical-review")).toBe(true);
  });

  it("counts featured specialties correctly", () => {
    const summaries = featuredSummaries(tagCounts(questions));
    for (const s of summaries) {
      expect(s.total).toBe(questionsForTopic(questions, s.tag).length);
    }
    expect(summaries.every((s) => s.total > 0)).toBe(true);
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

describe("Topics sections (20.3)", () => {
  const make = (id: string, tags: string[]) => ({ id, tags }) as Question;

  it("keeps featured specialties in their fixed order, leaving out empty ones", () => {
    const counts = tagCounts([make("a", ["respiratory"]), make("b", ["cardiovascular", "respiratory"])]);
    expect(featuredSummaries(counts).map((s) => s.tag)).toEqual(["cardiovascular", "respiratory"]);
  });

  it("shows a new tag under Top tags once enough questions use it, with no code change", () => {
    const bank = [make("a", ["respiratory", "sepsis"])];
    expect(topTagSummaries(tagCounts(bank)).map((t) => t.tag)).not.toContain("sepsis");
    for (let i = 1; i < TOP_TAGS_MIN_COUNT; i++) bank.push(make(`b${i}`, ["sepsis"]));
    expect(topTagSummaries(tagCounts(bank))).toContainEqual({ tag: "sepsis", label: "Sepsis", total: TOP_TAGS_MIN_COUNT });
  });

  it("leaves featured and automatic tags out of Top tags, most used first, up to the limit", () => {
    const counts = [
      { tag: "prescribing", count: 9 },
      { tag: "needs-reference", count: 7 },
      { tag: "investigations", count: 3 },
      { tag: "anticoagulation", count: 4 },
      { tag: "diabetes", count: 3 },
      { tag: "asthma", count: 1 },
    ];
    expect(topTagSummaries(counts).map((t) => t.tag)).toEqual(["anticoagulation", "diabetes", "investigations"]);
    expect(topTagSummaries(counts, 2)).toHaveLength(2);
    expect(topTagSummaries(counts, 12, 1).map((t) => t.tag)).toContain("asthma");
  });

  it("gives the real bank both sections", async () => {
    const { specialties, topTags } = topicSections(tagCounts(await loadQuestionsFromDir()));
    expect(specialties.length).toBeGreaterThan(0);
    expect(topTags.length).toBeGreaterThan(0);
    expect(topTags.every((t) => t.total >= TOP_TAGS_MIN_COUNT)).toBe(true);
  });
});

describe("practiceSections (20.8)", () => {
  const counts = [
    { tag: "respiratory", count: 4 },
    { tag: "drug-interactions", count: 3 },
    { tag: "bronchiolitis", count: 1 },
  ];

  it("puts followed tags first, in follow order, and leaves them out of the other groups", () => {
    const s = practiceSections(counts, ["bronchiolitis", "respiratory", "not-in-bank"]);
    expect(s.yourTags.map((t) => t.tag)).toEqual(["bronchiolitis", "respiratory"]);
    expect(s.yourTags[1]).toEqual({ tag: "respiratory", label: "Respiratory", total: 4 });
    expect(s.specialties.map((t) => t.tag)).not.toContain("respiratory");
    expect(s.topTags.map((t) => t.tag)).toEqual(["drug-interactions"]);
  });

  it("is the usual groups when nothing is followed", () => {
    expect(practiceSections(counts, [])).toEqual({ yourTags: [], ...topicSections(counts) });
  });
});

describe("practicePreselect (20.5)", () => {
  const counts = [
    { tag: "respiratory", count: 4 },
    { tag: "drug-interactions", count: 3 },
    { tag: "bronchiolitis", count: 1 },
    { tag: "needs-reference", count: 1 },
  ];
  const sections = topicSections(counts);

  it("ticks an existing box for a specialty or top tag", () => {
    expect(practicePreselect("respiratory", counts, sections)).toMatchObject({ tag: "respiratory", extra: false });
    expect(practicePreselect("drug-interactions", counts, sections)).toMatchObject({ extra: false });
  });

  it("adds any other tag in the bank as an extra box", () => {
    expect(practicePreselect("bronchiolitis", counts, sections)).toEqual({
      tag: "bronchiolitis",
      label: "Bronchiolitis",
      total: 1,
      extra: true,
    });
  });

  it("ignores unknown, missing and automatic tags", () => {
    expect(practicePreselect("made-up", counts, sections)).toBeNull();
    expect(practicePreselect(undefined, counts, sections)).toBeNull();
    expect(practicePreselect("needs-reference", counts, sections)).toBeNull();
  });
});

describe("tagsOf", () => {
  it("lists featured specialties first, then other tags, without needs-reference", () => {
    const q = { id: "x", tags: ["asthma", "needs-reference", "paediatrics", "respiratory"] } as Question;
    expect(tagsOf(q)).toEqual([
      { tag: "respiratory", label: "Respiratory", featured: true },
      { tag: "paediatrics", label: "Paediatrics", featured: true },
      { tag: "asthma", label: "Asthma", featured: false },
    ]);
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
