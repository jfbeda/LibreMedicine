import { beforeAll, describe, expect, it } from "vitest";
import type { ValidateFunction } from "ajv";
import { loadQuestionsFromDir, loadQuestionValidator } from "./load";
import { mergeBank, type BankRow } from "./merge";
import type { Question } from "./types";

let validate: ValidateFunction;
let files: Question[];
beforeAll(async () => {
  validate = await loadQuestionValidator();
  files = await loadQuestionsFromDir();
});

const row = (content: Partial<Question> & { id: string }, extra: Partial<BankRow> = {}): BankRow => ({
  id: content.id,
  content,
  hidden: false,
  version: 1,
  source: "site",
  ...extra,
});

describe("mergeBank", () => {
  it("keeps the files when the database is empty", () => {
    const m = mergeBank(files, [], validate);
    expect(m.questions).toHaveLength(20);
    expect(m.edited.size).toBe(0);
  });

  it("adds a site question and lists it as edited", () => {
    const base = files[0];
    const site = { ...base, id: "respiratory-new001" };
    const m = mergeBank(files, [row(site, { version: 3 })], validate);
    expect(m.questions).toHaveLength(21);
    expect(m.questions.find((q) => q.id === "respiratory-new001")).toEqual(site);
    expect(m.edited.get("respiratory-new001")).toBe(3);
  });

  it("lets a database row replace the file with the same id", () => {
    const base = files.find((q) => q.id === "resp-pe-investigation-001")!;
    const edited = { ...base, stem: base.stem + "\n\nEdited." };
    const m = mergeBank(files, [row(edited, { source: "file", version: 2 })], validate);
    expect(m.questions).toHaveLength(20);
    expect(m.questions.find((q) => q.id === base.id)!.stem).toMatch(/Edited\.$/);
  });

  it("removes hidden questions, including hidden edits of files", () => {
    const base = files.find((q) => q.id === "resp-pe-investigation-001")!;
    const m = mergeBank(files, [row(base, { hidden: true, source: "file" })], validate);
    expect(m.questions.some((q) => q.id === base.id)).toBe(false);
    expect(m.hidden.has(base.id)).toBe(true);
  });

  it("skips rows that fail the schema, a mismatched id, or an answer that isn't an option", () => {
    const base = files[0];
    const bad = [
      row({ id: "broken-001", stem: "no options" } as Question),
      { ...row({ ...base, id: "x-001" }), id: "y-001" },
      row({ ...base, id: "z-001", answer: "E", options: { A: "1", B: "2", C: "3", D: "4" } }),
    ];
    const m = mergeBank(files, bad, validate);
    expect(m.questions).toHaveLength(20);
    expect(m.invalid.sort()).toEqual(["broken-001", "y-001", "z-001"]);
  });
});
