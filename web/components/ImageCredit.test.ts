import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { QuestionImage } from "@/lib/images/credit";
import { ImageCredit } from "./ImageCredit";

const url = "https://abc.supabase.co/storage/v1/object/public/question-images/x/abcdefghijklmnop.jpg";
const render = (image: Parameters<typeof ImageCredit>[0]["image"]) =>
  renderToStaticMarkup(createElement(ImageCredit, { image }));

describe("ImageCredit (24.5)", () => {
  const external: QuestionImage = {
    url,
    source: "external",
    author: "Jane Doe",
    licence: "CC-BY-SA-3.0",
    source_url: "https://commons.wikimedia.org/wiki/File:Example.jpg",
    title: "Atrial fibrillation ECG",
    changes: "cropped",
    privacy_confirmed: true,
  };

  it("puts the full credit behind a closed 'Image credit' disclosure", () => {
    const html = render(external);
    expect(html).toMatch(/^<details[^>]*><summary>Image credit<\/summary>/);
    expect(html).not.toContain("<details open");
    // The summary itself gives nothing away; the full credit is inside.
    const summary = html.match(/<summary>(.*?)<\/summary>/)?.[1];
    expect(summary).toBe("Image credit");
    for (const part of [
      "Atrial fibrillation ECG",
      "Jane Doe",
      "https://creativecommons.org/licenses/by-sa/3.0/",
      "CC BY-SA 3.0",
      "https://commons.wikimedia.org/wiki/File:Example.jpg",
      "Wikimedia Commons",
      "(cropped)",
    ])
      expect(html).toContain(part);
  });

  it("credits own work with its licence", () => {
    const html = render({ url, source: "own-work", author: "jdoe", licence: "CC-BY-SA-4.0", privacy_confirmed: true });
    expect(html).toContain("<summary>Image credit</summary>");
    expect(html).toContain("jdoe");
    expect(html).toContain("(own work)");
  });

  it("keeps the missing-credit warning visible, not behind the disclosure", () => {
    const html = render({ url, credit_missing: true });
    expect(html).not.toContain("<details");
    expect(html).toContain("The credit for this image is missing");
  });
});
