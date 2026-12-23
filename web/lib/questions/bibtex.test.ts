import { describe, expect, it } from "vitest";
import { addToRows, parseBibtex, tidyLatex } from "./bibtex";

// Made-up entries in the usual shapes; none is meant to be a real source.
const ARTICLE = `@article{smith2020,
  author  = {Smith, Anna and Jones, Ben},
  title   = {{Example} trial of drug {X} in condition {Y}},
  journal = {Journal of Examples},
  year    = 2020,
  volume  = {12},
  doi     = {10.1000/example.123}
}`;

const BOOK = `@book{notes,
  title     = "Clinical Notes \\& Examples",
  publisher = {Example Press},
  year      = {2019},
}`;

const WEBSITE = `@misc{guide,
  title        = {Example guideline},
  organization = {Example Health Body},
  date         = {2024-03-01},
  url          = {https://example.org/guideline},
}`;

describe("parseBibtex (41.6)", () => {
  it("reads an article, using the journal as the publisher and the DOI as the link", () => {
    expect(parseBibtex(ARTICLE)).toEqual({
      references: [
        {
          title: "Example trial of drug X in condition Y",
          publisher: "Journal of Examples",
          year: "2020",
          url: "https://doi.org/10.1000/example.123",
        },
      ],
      problems: [],
    });
  });

  it("reads a book in quotes and a website with a biblatex date", () => {
    const { references, problems } = parseBibtex(`${BOOK}\n\n${WEBSITE}`);
    expect(problems).toEqual([]);
    expect(references).toEqual([
      { title: "Clinical Notes & Examples", publisher: "Example Press", year: "2019", url: "" },
      { title: "Example guideline", publisher: "Example Health Body", year: "2024", url: "https://example.org/guideline" },
    ]);
  });

  it("skips @string, @comment and @preamble, and text between entries", () => {
    const text = `Exported from my library.\n@string{jex = "Journal of Examples"}\n@comment{ignore me}\n${BOOK}`;
    const { references, problems } = parseBibtex(text);
    expect(problems).toEqual([]);
    expect(references).toHaveLength(1);
  });

  it("reports what it can't use instead of dropping it silently", () => {
    expect(parseBibtex("just some text").problems[0]).toMatch(/No BibTeX entries found/);
    expect(parseBibtex("@book{nothing, year = 2020}").problems).toEqual([
      "“nothing” has no title, link or DOI, so it was left out.",
    ]);
    expect(parseBibtex("@book{open, title = {Unclosed}").problems[0]).toMatch(/isn't closed/);
    const http = parseBibtex("@misc{old, title = {Old page}, url = {http://example.org}}");
    expect(http.references).toEqual([{ title: "Old page", publisher: "", year: "", url: "" }]);
    expect(http.problems[0]).toMatch(/doesn't start with https/);
  });

  it("keeps good entries when another is broken", () => {
    const { references, problems } = parseBibtex(`@book{bad, title = {x} year = 1}\n${BOOK}`);
    expect(references.map((r) => r.title)).toEqual(["Clinical Notes & Examples"]);
    expect(problems[0]).toMatch(/Couldn't read the fields of “bad”/);
  });

  it("joins parts with # and accepts round brackets", () => {
    expect(parseBibtex('@misc(r, title = "Part one" # " and two")').references[0].title).toBe("Part one and two");
  });
});

describe("tidyLatex", () => {
  it.each([
    ["Caf\\'e", "Café"],
    ["{\\'E}cole", "École"],
    ['M\\"{u}ller', "Müller"],
    ["Fran\\c{c}ais", "Français"],
    ["Stra\\ss e", "Straße"],
    ["pages 1--10", "pages 1–10"],
    ["Dr.~Who", "Dr. Who"],
    ["\\emph{Very} {Important}", "Very Important"],
    ["A\n   wrapped   title", "A wrapped title"],
  ])("%j reads %j", (input, output) => {
    expect(tidyLatex(input)).toBe(output);
  });
});

describe("addToRows", () => {
  const empty = { title: "", publisher: "", year: "", url: "", quote: "" };
  const a = { title: "A", publisher: "", year: "", url: "" };
  const b = { title: "B", publisher: "", year: "", url: "" };
  const c = { title: "C", publisher: "", year: "", url: "" };

  it("fills empty rows first, then adds rows", () => {
    const kept = { ...empty, title: "Mine" };
    const result = addToRows([kept, { ...empty }], [a, b], 10);
    expect(result.rows.map((r) => r.title)).toEqual(["Mine", "A", "B"]);
    expect(result).toMatchObject({ added: 2, leftOver: 0 });
  });

  it("stops at the maximum and says how many didn't fit", () => {
    const result = addToRows([{ ...empty }], [a, b, c], 2);
    expect(result.rows.map((r) => r.title)).toEqual(["A", "B"]);
    expect(result).toMatchObject({ added: 2, leftOver: 1 });
  });
});
