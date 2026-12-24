import { describe, expect, it } from "vitest";
import {
  citationProblems,
  citationLabel,
  citedNumbers,
  hasCitations,
  removalMapping,
  renumberCitations,
  CITATION_NEEDED,
  splitCitations, citedNotes } from "./citations";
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

  it("names the box", () => {
    expect(citationProblems("See \\cite{3}.", 2, "Option 2's reason")[0]).toMatch(/^Option 2's reason cites reference 3/);
  });

  it("doesn't mistake other commands for citations", () => {
    expect(citationProblems("\\citation and \\cites are just text", 0)).toEqual([]);
  });
});

describe("renumberCitations", () => {
  it("renumbers after removing a reference, without pointing anywhere new", () => {
    const text = "A \\cite{1}. B \\cite{2}. C \\cite{3}. D \\cite{2,3}.";
    expect(renumberCitations(text, removalMapping(2, 3))).toBe(`A \\cite{1}. B ${CITATION_NEEDED}. C \\cite{2}. D \\cite{2}.`);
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

describe("citations with a note, as in LaTeX (37.2)", () => {
  it("reads the note in square brackets", () => {
    expect(splitCitations("See \\cite[p. 3]{1}.")).toEqual([
      { kind: "text", text: "See " },
      { kind: "cite", numbers: [1], note: "p. 3" },
      { kind: "text", text: "." },
    ]);
  });

  it("leaves out an empty note", () => {
    expect(splitCitations("\\cite[ ]{2}")).toEqual([{ kind: "cite", numbers: [2] }]);
  });

  it("labels it like LaTeX", () => {
    expect(citationLabel({ numbers: [1], note: "p. 3" })).toBe("[1, p. 3]");
    expect(citationLabel({ numbers: [1, 3], note: "ch. 2" })).toBe("[1, 3, ch. 2]");
    expect(citationLabel({ numbers: [1, 3] })).toBe("[1, 3]");
  });

  it("checks its numbers like any citation", () => {
    expect(citationProblems("\\cite[p. 3]{1} \\cite[pp. 4-5]{1,2}", 2)).toEqual([]);
    expect(citationProblems("\\cite[p. 3]{3}", 2)).toEqual([
      "The explanation cites reference 3, but there are only 2 references.",
    ]);
  });

  it.each(["\\cite[p. 3]", "\\cite[p. 3]{}", "\\cite[p. 3]{a}", "\\cite[p. 3{1}"])("reports the typo %j", (text) => {
    expect(citationProblems(text, 3)).toHaveLength(1);
  });

  it("keeps the note when renumbering", () => {
    expect(renumberCitations("\\cite[p. 3]{3} \\cite[p. 1]{2}", removalMapping(2, 3))).toBe(
      `\\cite[p. 3]{2} ${CITATION_NEEDED}`,
    );
  });
});

describe("citedNumbers", () => {
  it("lists each cited number once", () => {
    expect(citedNumbers("\\cite{2} \\cite{1,2} \\cite{x}")).toEqual([2, 1]);
  });
});

describe("citation needed, \\cite{?} (41.4)", () => {
  it("splits out as its own part", () => {
    expect(splitCitations("Steroids help \\cite{?}, and adrenaline \\cite{1}.")).toEqual([
      { kind: "text", text: "Steroids help " },
      { kind: "needed" },
      { kind: "text", text: ", and adrenaline " },
      { kind: "cite", numbers: [1] },
      { kind: "text", text: "." },
    ]);
    expect(splitCitations("\\cite{ ? }")).toEqual([{ kind: "needed" }]);
  });

  it("reads [citation needed]", () => {
    expect(citationLabel({ kind: "needed" })).toBe("[citation needed]");
    expect(CITATION_NEEDED).toBe("\\cite{?}");
  });

  it("is allowed with or without references, and isn't a cited reference", () => {
    expect(citationProblems("A claim \\cite{?}.", 0)).toEqual([]);
    expect(hasCitations("A claim \\cite{?}.")).toBe(false);
    expect(citedNumbers("\\cite{?} \\cite{2}")).toEqual([2]);
  });

  it("can't carry a note or be mixed with numbers", () => {
    expect(citationProblems("\\cite[p. 3]{?}", 2)).toHaveLength(1);
    expect(citationProblems("\\cite{1,?}", 2)).toHaveLength(1);
  });

  it("is left alone when renumbering", () => {
    expect(renumberCitations("\\cite{?} \\cite{3}", removalMapping(1, 3))).toBe("\\cite{?} \\cite{2}");
  });
});

describe("\\cite{1, 3} with a space, as in LaTeX (41.9)", () => {
  it("is read, checked and labelled like \\cite{1,3}", () => {
    expect(splitCitations("x \\cite{1, 3}")[1]).toEqual({ kind: "cite", numbers: [1, 3] });
    expect(citationProblems("x \\cite{1, 3} and \\cite[p. 2]{2, 3}", 3)).toEqual([]);
    expect(citationLabel({ numbers: [1, 3] })).toBe("[1, 3]");
  });

  it("keeps the writer's spacing when renumbering", () => {
    expect(renumberCitations("\\cite{1, 3} \\cite{1,3}", removalMapping(2, 3))).toBe("\\cite{1, 2} \\cite{1,2}");
  });
});

describe("citedNotes (47.1)", () => {
  it("lists the notes cited with one reference, without repeats", () => {
    const text = "A \\cite[1.3.4]{1}. B \\cite[p. 3]{1, 2}. C \\cite[1.3.4]{1}. D \\cite[2.1]{2}. E \\cite{1}.";
    expect(citedNotes(text, 1)).toEqual(["1.3.4", "p. 3"]);
    expect(citedNotes(text, 2)).toEqual(["p. 3", "2.1"]);
    expect(citedNotes(text, 3)).toEqual([]);
  });
});
