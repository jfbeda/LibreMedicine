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
    const html = render({ text: "Line one \\cite{1}\nLine two", referenceCount: 1 });
    expect(html).toContain('href="#reference-1"');
    expect(html).toContain("<br/>Line two");
  });
});
