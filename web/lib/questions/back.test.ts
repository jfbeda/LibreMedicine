import { describe, expect, it } from "vitest";
import { chooseBack, questionHrefFromMyQuestions } from "./back";

const base = { inSession: false, from: null, topic: null, tags: ["paediatrics", "bronchiolitis"] };

describe("chooseBack (24.7)", () => {
  it("goes back to My questions when the question was opened from there", () => {
    expect(chooseBack({ ...base, from: "my-questions" })).toEqual({
      kind: "my-questions",
      href: "/my-questions",
      label: "my questions",
    });
  });

  it("keeps the tag's back link when opened from a tag", () => {
    expect(chooseBack({ ...base, topic: "bronchiolitis" })).toEqual({ kind: "topic", tag: "bronchiolitis" });
  });

  it("names no tag when the reader didn't come from one, or from a tag the question doesn't have", () => {
    expect(chooseBack(base)).toEqual({ kind: "none" });
    expect(chooseBack({ ...base, topic: "cardiology" })).toEqual({ kind: "none" });
  });

  it("ignores unknown from values", () => {
    expect(chooseBack({ ...base, from: "https://example.org" })).toEqual({ kind: "none" });
    expect(chooseBack({ ...base, from: "admin", topic: "paediatrics" })).toEqual({ kind: "topic", tag: "paediatrics" });
  });

  it("lets a practice session win over everything else", () => {
    expect(chooseBack({ ...base, inSession: true, from: "my-questions", topic: "paediatrics" })).toEqual({
      kind: "session",
    });
  });

  it("builds My questions' links", () => {
    expect(questionHrefFromMyQuestions("paeds-abc123")).toBe("/questions/paeds-abc123?from=my-questions");
  });
});
