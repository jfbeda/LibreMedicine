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
    expect(m.questions).toHaveLength(files.length);
    expect(m.edited.size).toBe(0);
  });

  it("adds a site question and lists it as edited", () => {
    const base = files[0];
    const site = { ...base, id: "respiratory-new001" };
    const m = mergeBank(files, [row(site, { version: 3 })], validate);
    expect(m.questions).toHaveLength(files.length + 1);
    expect(m.questions.find((q) => q.id === "respiratory-new001")).toEqual(site);
    expect(m.edited.get("respiratory-new001")).toBe(3);
  });

  it("lets a database row replace the file with the same id", () => {
    const base = files.find((q) => q.id === "resp-pe-investigation-001")!;
    const edited = { ...base, stem: base.stem + "\n\nEdited." };
    const m = mergeBank(files, [row(edited, { source: "file", version: 2 })], validate);
    expect(m.questions).toHaveLength(files.length);
    expect(m.questions.find((q) => q.id === base.id)!.stem).toMatch(/Edited\.$/);
  });

  it("records every row's version, including skipped rows, for edit conflicts (22.1)", () => {
    const base = files.find((q) => q.id === "resp-pe-investigation-001")!;
    const m = mergeBank(
      files,
      [row({ ...base, stem: "" }, { source: "file", version: 5 }), row({ ...base, id: "new-001" }, { version: 2 })],
      validate,
    );
    // The broken edit is skipped, so the file shows, but an edit of it must start from version 5.
    expect(m.invalid).toEqual([base.id]);
    expect(m.versions.get(base.id)).toBe(5);
    expect(m.versions.get("new-001")).toBe(2);
    expect(m.versions.has(files.find((q) => q.id !== base.id)!.id)).toBe(false);
  });

  it("removes hidden questions, including hidden edits of files", () => {
    const base = files.find((q) => q.id === "resp-pe-investigation-001")!;
    const m = mergeBank(files, [row(base, { hidden: true, source: "file" })], validate);
    expect(m.questions.some((q) => q.id === base.id)).toBe(false);
    expect(m.hidden.has(base.id)).toBe(true);
  });

  it("leaves out deleted questions, file-only or edited on the site, and keeps them for undoing (24.8)", () => {
    const fileOnly = files.find((q) => q.id === "resp-pe-investigation-001")!;
    const editedFile = files.find((q) => q.id !== fileOnly.id)!;
    const site = { ...files[0], id: "respiratory-new001" };
    const edited = { ...editedFile, stem: `${editedFile.stem} Edited.` };
    const deletedIds = new Set([fileOnly.id, editedFile.id, site.id, "gone-001"]);
    const m = mergeBank(files, [row(site), row(edited, { source: "file", version: 2 })], validate, deletedIds);

    expect(m.questions).toHaveLength(files.length - 2);
    for (const id of deletedIds) expect(m.questions.some((q) => q.id === id)).toBe(false);
    // Kept as they were (the site edit, not the file), so the Moderation page can show them.
    expect(m.deleted.map((q) => q.id)).toEqual([editedFile.id, fileOnly.id, site.id].sort());
    expect(m.deleted.find((q) => q.id === editedFile.id)!.stem).toMatch(/Edited\.$/);
    // Every deleted id, even one with no question left, so a new question never reuses it.
    expect(m.deletedIds.has("gone-001")).toBe(true);
  });

  it("skips rows that fail the schema, a mismatched id, or an answer that isn't an option", () => {
    const base = files[0];
    const bad = [
      row({ id: "broken-001", stem: "no options" } as Question),
      { ...row({ ...base, id: "x-001" }), id: "y-001" },
      row({ ...base, id: "z-001", answer: "E", options: { A: "1", B: "2", C: "3", D: "4" } }),
    ];
    const m = mergeBank(files, bad, validate);
    expect(m.questions).toHaveLength(files.length);
    expect(m.invalid.sort()).toEqual(["broken-001", "y-001", "z-001"]);
  });

  it("keeps a site question whose image was saved before credits, marked credit missing (21.3)", () => {
    const base = files[0];
    const url = "https://abc.supabase.co/storage/v1/object/public/question-images/x/abcdefghijklmnop.png";
    const old = { ...base, id: "old-image-001", image: { url, alt: "Chest X-ray" } } as unknown as Question;
    const m = mergeBank(files, [row(old)], validate);
    expect(m.invalid).toEqual([]);
    // The old description is dropped (24.4): it's never shown.
    expect(m.questions.find((q) => q.id === "old-image-001")?.image).toEqual({ url, credit_missing: true });
  });

  it("keeps a legacy image that has only a url (24.4)", () => {
    const url = "https://abc.supabase.co/storage/v1/object/public/question-images/x/abcdefghijklmnop.png";
    const old = { ...files[0], id: "old-image-002", image: { url } } as unknown as Question;
    const m = mergeBank(files, [row(old)], validate);
    expect(m.invalid).toEqual([]);
    expect(m.questions.find((q) => q.id === "old-image-002")?.image).toEqual({ url, credit_missing: true });
  });

  it("still skips a row whose image is broken in other ways", () => {
    const base = files[0];
    const bad = { ...base, id: "bad-image-001", image: { url: "http://x", alt: "" } } as unknown as Question;
    expect(mergeBank(files, [row(bad)], validate).invalid).toEqual(["bad-image-001"]);
  });
});
