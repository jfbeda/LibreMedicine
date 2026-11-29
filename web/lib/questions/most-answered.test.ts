import { describe, expect, it } from "vitest";
import { mostAnswered, stemPreview } from "./most-answered";
import type { Question } from "./types";

const q = (id: string, tags: string[] = ["asthma"], stem = `Stem of ${id}.`) => ({ id, tags, stem }) as Question;

describe("mostAnswered (24.10)", () => {
  const bank = [q("c-001"), q("a-001"), q("b-001"), q("d-001")];

  it("puts the most answered first, counting people, with ties by id and unanswered as 0", () => {
    const stats = new Map([
      ["b-001", { people: 7 }],
      ["d-001", { people: 7 }],
      ["a-001", { people: 2 }],
    ]);
    const rows = mostAnswered(bank, stats);
    expect(rows.map((r) => [r.id, r.people])).toEqual([
      ["b-001", 7],
      ["d-001", 7],
      ["a-001", 2],
      ["c-001", 0],
    ]);
  });

  it("lists only the questions given (hidden and deleted ones are left out by the caller), ignoring stray totals", () => {
    const rows = mostAnswered([q("a-001")], new Map([["deleted-001", { people: 50 }], ["a-001", { people: 1 }]]));
    expect(rows.map((r) => r.id)).toEqual(["a-001"]);
  });

  it("works without totals: id order, no counts", () => {
    const rows = mostAnswered(bank, null);
    expect(rows.map((r) => r.id)).toEqual(["a-001", "b-001", "c-001", "d-001"]);
    expect(rows.every((r) => r.people === null)).toBe(true);
  });

  it("marks the questions you've answered, without changing the order (25.3)", () => {
    const rows = mostAnswered(bank, new Map([["c-001", { people: 3 }]]), new Set(["a-001", "c-001"]));
    expect(rows.map((r) => [r.id, r.answered])).toEqual([
      ["c-001", true],
      ["a-001", true],
      ["b-001", false],
      ["d-001", false],
    ]);
    expect(mostAnswered(bank, null).every((r) => !r.answered)).toBe(true);
  });

  it("shows the writer's tags only", () => {
    const [row] = mostAnswered([q("a-001", ["asthma", "needs-reference", "flag-for-deletion", "respiratory"])], null);
    expect(row.tags).toEqual(["asthma", "respiratory"]);
  });
});

describe("stemPreview", () => {
  it("keeps short stems, and cuts long ones at a word on one line", () => {
    expect(stemPreview("A 20-year-old\n\nhas wheeze.")).toBe("A 20-year-old has wheeze.");
    const long = "word ".repeat(40);
    const cut = stemPreview(long, 22);
    expect(cut).toBe("word word word word…");
    expect(stemPreview("x".repeat(30), 10)).toBe(`${"x".repeat(10)}…`);
  });
});
