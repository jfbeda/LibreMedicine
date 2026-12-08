import { describe, expect, it } from "vitest";
import {
  citationProblems,
  citedNumbers,
  hasCitations,
  removalMapping,
  renumberCitations,
  REMOVED_CITE,
  splitCitations,
} from "./citations";
import { fillPlaceholders } from "./placeholders";

describe("splitCitations", () => {
  it("finds single and multiple citations", () => {
    expect(splitCitations("Give adrenaline \\cite{1}. Not steroids \\cite{1, 3}.")).toEqual([
      { kind: "text", text: "Give adrenaline " },
      { kind: "cite", numbers: [1] },
      { kind: "text", text: ". Not steroids " },
      { kind: "cite", numbers: [1, 3] },
      { kind: "text", text: "." },
    ]);
  });

  it("leaves text without citations alone", () => {
    expect(splitCitations("No citations here.")).toEqual([{ kind: "text", text: "No citations here." }]);
    expect(splitCitations("")).toEqual([]);
    expect(hasCitations("\\cite{a}")).toBe(false);
    expect(hasCitations("x \\cite{2}")).toBe(true);
  });

  it("works alongside placeholders", () => {
    const filled = fillPlaceholders("\\correct is right \\cite{2}; \\answerA is not.", "B");
    expect(filled).toBe("B is right \\cite{2}; A is not.");
    expect(splitCitations(filled)[1]).toEqual({ kind: "cite", numbers: [2] });
  });
});

describe("citationProblems", () => {
  it("accepts citations of references that exist", () => {
    expect(citationProblems("a \\cite{1} b \\cite{2,3} c \\cite{ 1 , 2 }", 3)).toEqual([]);
    expect(citationProblems("No citations.", 0)).toEqual([]);
  });

  it("reports citations of missing references", () => {
    expect(citationProblems("\\cite{4}", 3)).toEqual(["The explanation cites reference 4, but there are only 3 references."]);
    expect(citationProblems("\\cite{2}", 1)).toEqual(["The explanation cites reference 2, but there is only 1 reference."]);
    expect(citationProblems("\\cite{1}", 0)).toEqual(["The explanation cites reference 1, but there are no references."]);
    expect(citationProblems("\\cite{0}", 2)[0]).toMatch(/reference 0/);
  });

  it.each(["\\cite{}", "\\cite{a}", "\\cite[1]", "\\cite{1", "\\cite1", "\\cite{1;2}"])("reports the typo %j", (text) => {
    expect(citationProblems(text, 3)[0]).toMatch(/isn't a citation/);
  });

  it("names the box and flags removed references", () => {
    expect(citationProblems(`See ${REMOVED_CITE}.`, 2, "Option 2's reason")[0]).toMatch(
      /^Option 2's reason cites a reference you removed/,
    );
  });

  it("doesn't mistake other commands for citations", () => {
    expect(citationProblems("\\citation and \\cites are just text", 0)).toEqual([]);
  });
});

describe("renumberCitations", () => {
  it("renumbers after removing a reference, without pointing anywhere new", () => {
    const text = "A \\cite{1}. B \\cite{2}. C \\cite{3}. D \\cite{2,3}.";
    expect(renumberCitations(text, removalMapping(2, 3))).toBe(`A \\cite{1}. B ${REMOVED_CITE}. C \\cite{2}. D \\cite{2}.`);
  });

  it("maps editor rows to saved references", () => {
    // Row 2 was empty, so row 3 becomes reference 2.
    const mapping = new Map([
      [1, 1],
      [3, 2],
    ]);
    expect(renumberCitations("x \\cite{3} y \\cite{1,3}", mapping)).toBe("x \\cite{2} y \\cite{1,2}");
  });

  it("leaves text without citations unchanged", () => {
    expect(renumberCitations("Nothing to do.", removalMapping(1, 2))).toBe("Nothing to do.");
  });
});

describe("citedNumbers", () => {
  it("lists each cited number once", () => {
    expect(citedNumbers("\\cite{2} \\cite{1,2} \\cite{x}")).toEqual([2, 1]);
  });
});
