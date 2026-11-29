import { describe, expect, it } from "vitest";
import {
  creditLine,
  creditText,
  IMAGE_LICENCES,
  questionsNeedingImageCredit,
  sourceName,
  type QuestionImage,
} from "./credit";
import { fitWithin, hasExif } from "./clean";

const url = "https://abc.supabase.co/storage/v1/object/public/question-images/x/abcdefghijklmnop.jpg";

describe("creditText", () => {
  it("credits someone else's image with title, author, licence, source and changes", () => {
    const image: QuestionImage = {
      url,
      alt: "Chest X-ray",
      source: "external",
      author: "Jane Doe",
      licence: "CC-BY-SA-4.0",
      source_url: "https://commons.wikimedia.org/wiki/File:Example.jpg",
      title: "Chest X-ray",
      changes: "cropped",
      privacy_confirmed: true,
    };
    expect(creditText(image)).toBe(
      "Image: “Chest X-ray” by Jane Doe, CC BY-SA 4.0, via Wikimedia Commons (cropped)",
    );
    expect(creditLine(image).licence.url).toBe("https://creativecommons.org/licenses/by-sa/4.0/");
  });

  it("credits own work without a source", () => {
    const image: QuestionImage = {
      url,
      alt: "Diagram",
      source: "own-work",
      author: "jdoe",
      licence: "CC-BY-SA-4.0",
      privacy_confirmed: true,
    };
    expect(creditText(image)).toBe("Image: jdoe, CC BY-SA 4.0 (own work)");
  });

  it("names other sources by their site", () => {
    expect(sourceName("https://www.example.org/images/1")).toBe("example.org");
    expect(sourceName("not a url")).toBe("source");
  });

  it("offers only licences that allow reuse and changes", () => {
    expect(IMAGE_LICENCES.map((l) => l.label).join(" ")).not.toMatch(/NC|ND/);
    expect(IMAGE_LICENCES).toHaveLength(10);
  });
});

describe("cleaning helpers", () => {
  it("spots an EXIF block", () => {
    const exif = new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0x00, 0x10, 0x45, 0x78, 0x69, 0x66, 0x00, 0x00, 0x4d, 0x4d]);
    expect(hasExif(exif)).toBe(true);
    expect(hasExif(new Uint8Array([0xff, 0xd8, 0xff, 0xdb, 0x00, 0x43, 0x00]))).toBe(false);
  });

  it("scales the longest side down and keeps the proportions", () => {
    expect(fitWithin(4000, 3000, 2400)).toEqual({ width: 2400, height: 1800 });
    expect(fitWithin(800, 600, 2400)).toEqual({ width: 800, height: 600 });
    expect(fitWithin(3000, 4000, null)).toEqual({ width: 3000, height: 4000 });
  });
});

describe("questionsNeedingImageCredit (21.8)", () => {
  const credited: QuestionImage = {
    url,
    alt: "A chest X-ray",
    source: "own-work",
    author: "Anonymous",
    licence: "CC-BY-SA-4.0",
    privacy_confirmed: true,
  } as QuestionImage;
  const questions = [
    { id: "no-image" },
    { id: "credited", image: credited },
    { id: "legacy-1", image: { url, alt: "An ECG", credit_missing: true as const } },
    { id: "legacy-2", image: { url, alt: "A rash", credit_missing: true as const } },
  ];

  it("lists only questions whose image has no credit", () => {
    expect(questionsNeedingImageCredit(questions).map((q) => q.id)).toEqual(["legacy-1", "legacy-2"]);
  });

  it("is empty when every image is credited", () => {
    expect(questionsNeedingImageCredit(questions.slice(0, 2))).toEqual([]);
  });
});
