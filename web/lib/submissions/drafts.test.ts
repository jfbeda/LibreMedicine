import { describe, expect, it } from "vitest";
import type { SubmissionInput } from "./build";
import { draftContent, draftTitle, isEmptyDraft, parseDraft, parseDraftId } from "./drafts";

const blank = parseDraft({});

const written: SubmissionInput = {
  ...blank,
  tags: ["respiratory"],
  stem: "A 30-year-old woman has a wheeze.",
  options: { A: "One", B: "Two", C: "", D: "", E: "" },
  answer: "B",
  credit: "username",
  author: "Someone",
  imageAuthor: "Someone",
  originalWork: true,
};

describe("drafts (41.7)", () => {
  it("reads garbage as an empty form, never throwing", () => {
    for (const raw of [null, 3, "text", [], { stem: 5, options: "x", references: "y", tags: [1, "a"] }]) {
      const d = parseDraft(raw);
      expect(d.stem).toBe("");
      expect(d.references).toHaveLength(1);
      expect(Object.keys(d.options)).toEqual(["A", "B", "C", "D", "E"]);
    }
    expect(parseDraft({ tags: [1, "a"] }).tags).toEqual(["a"]);
    expect(parseDraft({ answer: "Z" }).answer).toBe("");
  });

  it("keeps what was written, round trip", () => {
    const saved = draftContent(written);
    expect(parseDraft(JSON.parse(JSON.stringify(saved)))).toEqual(saved);
    expect(saved.stem).toBe(written.stem);
    expect(saved.answer).toBe("B");
  });

  it("leaves out the server's parts and the own-work confirmation", () => {
    const saved = draftContent(written);
    expect(saved.author).toBe("");
    expect(saved).not.toHaveProperty("imageAuthor");
    expect(saved.originalWork).toBe(false);
  });

  it("knows an untouched form from a started one", () => {
    expect(isEmptyDraft(blank)).toBe(true);
    expect(isEmptyDraft({ ...blank, stem: "  " })).toBe(true);
    expect(isEmptyDraft({ ...blank, explanation: "Because." })).toBe(false);
    expect(isEmptyDraft({ ...blank, tags: ["x"] })).toBe(false);
  });

  it("names drafts by the start of the question", () => {
    expect(draftTitle({ stem: "  A  short\nstem " })).toBe("A short stem");
    expect(draftTitle({})).toBe("Untitled draft");
    expect(draftTitle({ stem: "word ".repeat(40) }, 20)).toBe("word word word word…");
  });

  it("accepts only UUIDs as draft ids", () => {
    expect(parseDraftId("0F8FAD5B-D9CB-469F-A165-70867728950E")).toBe("0f8fad5b-d9cb-469f-a165-70867728950e");
    expect(parseDraftId("1; drop table")).toBeNull();
    expect(parseDraftId(undefined)).toBeNull();
  });
});
