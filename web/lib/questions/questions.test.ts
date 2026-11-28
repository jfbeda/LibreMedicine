import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import type { ValidateFunction } from "ajv";
import { loadQuestionsFromDir, REPO_ROOT } from "./load";
import { compileQuestionSchema, isQuestionFilename, parseQuestionFile, splitFrontMatter } from "./parse";
import { tagCounts } from "./tags";
import { nextInTopic, questionsForTopic, tagsOf, topicSummaries, TOPICS } from "./topics";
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

  it("puts every question in at least one topic", () => {
    const topicTags = TOPICS.map((t) => t.tag);
    const orphans = questions.filter((q) => !q.tags.some((tag) => topicTags.includes(tag))).map((q) => q.id);
    expect(orphans).toEqual([]);
  });

  it("keeps the CLAUDE.md status on every seed question Claude wrote", () => {
    expect(questions.every((q) => q.status === "draft-needs-clinical-review")).toBe(true);
  });

  it("counts topics correctly", () => {
    const summaries = topicSummaries(questions);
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
