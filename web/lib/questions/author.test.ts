import { describe, expect, it } from "vitest";
import { authorName } from "./author";
import { loadQuestionsFromDir } from "./load";

describe("authorName (24.2)", () => {
  it("shows the writer's username", () => {
    expect(authorName("jbeda")).toBe("jbeda");
    expect(authorName("  Dr Who  ")).toBe("Dr Who");
  });

  it("shows Anonymous for anonymous or missing authors", () => {
    expect(authorName("Anonymous")).toBe("Anonymous");
    expect(authorName("")).toBe("Anonymous");
    expect(authorName(undefined)).toBe("Anonymous");
    expect(authorName(null)).toBe("Anonymous");
  });

  it("never shows an email address", () => {
    expect(authorName("someone@example.org")).toBe("Anonymous");
    expect(authorName("me @ home")).toBe("Anonymous");
  });

  it("gives every question file a name without an @", async () => {
    for (const q of await loadQuestionsFromDir()) expect(authorName(q.author)).not.toContain("@");
  });
});
