import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Paragraphs } from "./Paragraphs";

const render = (props: Parameters<typeof Paragraphs>[0]) => renderToStaticMarkup(createElement(Paragraphs, props));

describe("Paragraphs (46.1)", () => {
  it("keeps single line breaks, so a list of observations stays one per line", () => {
    const text = "Her observations are:\n\nBP: 110/78\nHR: 110 BPM\nRR: 22\nSpO\u2082: 93% on room air";
    expect(render({ text })).toBe(
      "<p>Her observations are:</p><p>BP: 110/78<br/>HR: 110 BPM<br/>RR: 22<br/>SpO\u2082: 93% on room air</p>",
    );
  });

  it("splits paragraphs on blank lines and ignores stray spaces and empty lines", () => {
    expect(render({ text: "  One.  \n \n\n Two. \n" })).toBe("<p>One.</p><p>Two.</p>");
  });

  it("still puts each option explanation in its own paragraph", () => {
    expect(render({ text: "Why:\nA: first\nB: second", optionLines: true })).toBe(
      "<p>Why:</p><p>A: first</p><p>B: second</p>",
    );
  });

  it("still links citations on each line", () => {
    const html = render({ text: "Line one \\cite{1}\nLine two", references: [{ title: "A guideline" }] });
    expect(html).toContain('href="#reference-1"');
    expect(html).toContain("<br/>Line two");
  });
});

describe("Citing a point of a reference (47.1)", () => {
  const references = [
    { title: "Guideline one", points: [{ label: "1.3.4", text: "Offer X." }, { label: "1.5.2", text: "Consider Y." }] },
    { title: "Guideline two" },
  ];

  it("links a note that names a point to that point", () => {
    const html = render({ text: "Offer X \\cite[1.5.2]{1}.", references });
    expect(html).toContain('<a href="#reference-1" aria-label="Reference 1">1</a>');
    expect(html).toContain('href="#reference-1-point-2" aria-label="Reference 1, point 1.5.2">1.5.2</a>');
  });

  it("matches loosely and finds the point among several cited references", () => {
    const html = render({ text: "\\cite[ 1.3.4 ]{2, 1}", references });
    expect(html).toContain('href="#reference-1-point-1"');
  });

  it("leaves other notes, such as a page, as plain text", () => {
    const html = render({ text: "\\cite[p. 3]{1}", references });
    expect(html).not.toContain("point");
    expect(html).toContain(", p. 3");
  });
});
