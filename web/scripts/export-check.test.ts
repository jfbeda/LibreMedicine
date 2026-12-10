import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { questionToFile } from "@/lib/github/question-file";
import { loadQuestionsFromDir, SCHEMA_PATH } from "@/lib/questions/load";
import { exportProblems, exportRows, imageCopyName, loadValidator } from "./export-check.mjs";

const dirs: string[] = [];
afterEach(async () => {
  await Promise.all(dirs.splice(0).map((d) => rm(d, { recursive: true, force: true })));
});

describe("export-questions (21.7)", () => {
  it("writes every valid question and names the one whose image has no credit", async () => {
    const [base] = await loadQuestionsFromDir();
    const validate = await loadValidator(SCHEMA_PATH);
    const dir = await mkdtemp(path.join(tmpdir(), "export-"));
    dirs.push(dir);

    const rows = [
      { id: "site-good-001", content: { ...base, id: "site-good-001" }, hidden: false, version: 2 },
      {
        id: "site-legacy-image-001",
        // Saved before image credits (21.3): only url and alt.
        content: { ...base, id: "site-legacy-image-001", image: { url: "https://example.org/x.png", alt: "An X-ray" } },
        hidden: false,
        version: 1,
      },
      { id: "site-good-002", content: { ...base, id: "site-good-002", stem: `${base.stem} Edited.` }, hidden: false, version: 3 },
      { id: "site-hidden-001", content: { ...base, id: "site-hidden-001" }, hidden: true, version: 1 },
    ];
    const lines: string[] = [];
    const result = await exportRows(rows, { questionsDir: dir, validate, questionToFile, log: (l: string) => lines.push(l) });

    expect(result).toMatchObject({ written: 2, unchanged: 0, skipped: ["site-legacy-image-001"], hidden: ["site-hidden-001"] });
    expect((await readdir(dir)).sort()).toEqual(["site-good-001.md", "site-good-002.md"]);
    const skippedLine = lines.find((l) => l.startsWith("Skipped"));
    expect(skippedLine).toMatch(/^Skipped site-legacy-image-001: image needs .*source.*author.*licence.*; add the credit on the site$/);
    // The written files pass the same checks the build applies to question files.
    await expect(loadQuestionsFromDir(dir)).resolves.toHaveLength(2);

    // A second export finds nothing to change.
    const again = await exportRows(rows, { questionsDir: dir, validate, questionToFile, log: () => {} });
    expect(again).toMatchObject({ written: 0, unchanged: 2 });
  });

  it("doesn't write deleted questions and removes their files, site or file-only (24.8)", async () => {
    const [base] = await loadQuestionsFromDir();
    const validate = await loadValidator(SCHEMA_PATH);
    const dir = await mkdtemp(path.join(tmpdir(), "export-"));
    dirs.push(dir);
    // Two files already in the folder: one edited on the site, one only ever a file.
    await writeFile(path.join(dir, "site-deleted-001.md"), questionToFile({ ...base, id: "site-deleted-001" }));
    await writeFile(path.join(dir, "file-deleted-001.md"), questionToFile({ ...base, id: "file-deleted-001" }));
    const rows = [
      { id: "site-kept-001", content: { ...base, id: "site-kept-001" }, hidden: false, version: 1 },
      { id: "site-deleted-001", content: { ...base, id: "site-deleted-001" }, hidden: false, version: 2 },
    ];
    const deletedIds = new Set(["site-deleted-001", "file-deleted-001", "never-existed-001", "../escape"]);
    const result = await exportRows(rows, { questionsDir: dir, validate, questionToFile, deletedIds, log: () => {} });
    expect(result).toMatchObject({ written: 1, removed: ["file-deleted-001", "site-deleted-001"] });
    expect(await readdir(dir)).toEqual(["site-kept-001.md"]);
  });

  it("reports a mismatched id and an answer that isn't an option", async () => {
    const [base] = await loadQuestionsFromDir();
    const validate = await loadValidator(SCHEMA_PATH);
    expect(exportProblems({ id: "a-001", content: { ...base, id: "b-001" } }, validate)).toEqual(["content id doesn't match"]);
    const noAnswer = exportProblems({ id: "a-001", content: { ...base, id: "a-001", answer: "E", options: { A: "1", B: "2", C: "3", D: "4" } } }, validate);
    expect(noAnswer).toContain('answer "E" is not one of the options');
    expect(exportProblems({ id: "a-001", content: { ...base, id: "a-001" } }, validate)).toEqual([]);
  });

  describe("image copies (39.12)", () => {
    const UID = "ef8a69b7-4a4a-44dd-8461-e3ea2bc38e83";
    const upload = (file: string) => `https://abc.supabase.co/storage/v1/object/public/question-images/${UID}/${file}`;
    const image = (file: string) =>
      ({
        url: upload(file),
        source: "own-work",
        author: "Anonymous",
        licence: "CC-BY-SA-4.0",
        privacy_confirmed: true,
      }) as const;

    it("names a copy after the question and the stored file, only for uploads", () => {
      expect(imageCopyName("cardio-001", upload("abcdefghijklmnop.jpg"))).toBe("cardio-001-abcdefghijklmnop.jpg");
      expect(imageCopyName("cardio-001", "https://example.org/x.jpg")).toBeNull();
      expect(imageCopyName("../x", upload("abcdefghijklmnop.jpg"))).toBeNull();
    });

    it("copies each image, points the file at it, and removes copies nothing uses", async () => {
      const [first] = await loadQuestionsFromDir();
      const base = { ...first, image: undefined };
      const validate = await loadValidator(SCHEMA_PATH);
      const dir = await mkdtemp(path.join(tmpdir(), "export-"));
      dirs.push(dir);
      await mkdir(path.join(dir, "images"));
      // An old copy from a replaced image, and a stray file the cleanup must not touch.
      await writeFile(path.join(dir, "images", "q-001-oldoldoldoldoldo.png"), "old");
      await writeFile(path.join(dir, "images", "README.txt"), "keep");
      // A hidden question's file keeps its copy.
      await writeFile(path.join(dir, "images", "q-hidden-aaaaaaaaaaaaaaaa.png"), "hidden");
      await writeFile(
        path.join(dir, "q-hidden.md"),
        questionToFile({ ...base, id: "q-hidden", image: { ...image("aaaaaaaaaaaaaaaa.png"), file: "images/q-hidden-aaaaaaaaaaaaaaaa.png" } }),
      );

      const rows = [
        { id: "q-001", content: { ...base, id: "q-001", image: image("abcdefghijklmnop.jpg") }, hidden: false, version: 2 },
        { id: "q-002", content: { ...base, id: "q-002" }, hidden: false, version: 1 },
        { id: "q-hidden", content: { ...base, id: "q-hidden" }, hidden: true, version: 1 },
      ];
      const fetched: string[] = [];
      const downloadImage = async (url: string) => {
        fetched.push(url);
        return Buffer.from("jpeg bytes");
      };
      const result = await exportRows(rows, { questionsDir: dir, validate, questionToFile, downloadImage, log: () => {} });

      expect(result.imagesCopied).toEqual(["q-001-abcdefghijklmnop.jpg"]);
      expect(result.imagesRemoved).toEqual(["q-001-oldoldoldoldoldo.png"]);
      expect((await readdir(path.join(dir, "images"))).sort()).toEqual([
        "README.txt",
        "q-001-abcdefghijklmnop.jpg",
        "q-hidden-aaaaaaaaaaaaaaaa.png",
      ]);
      expect(await readFile(path.join(dir, "images", "q-001-abcdefghijklmnop.jpg"), "utf8")).toBe("jpeg bytes");
      expect(await readFile(path.join(dir, "q-001.md"), "utf8")).toContain("file: images/q-001-abcdefghijklmnop.jpg");
      await expect(loadQuestionsFromDir(dir)).resolves.toHaveLength(3);

      // A second export downloads nothing and changes nothing.
      const again = await exportRows(rows, { questionsDir: dir, validate, questionToFile, downloadImage, log: () => {} });
      expect(fetched).toHaveLength(1);
      expect(again).toMatchObject({ written: 0, unchanged: 2, imagesCopied: [], imagesRemoved: [] });
    });

    it("writes the question without image.file if the download fails", async () => {
      const [base] = await loadQuestionsFromDir();
      const validate = await loadValidator(SCHEMA_PATH);
      const dir = await mkdtemp(path.join(tmpdir(), "export-"));
      dirs.push(dir);
      const rows = [{ id: "q-001", content: { ...base, id: "q-001", image: image("abcdefghijklmnop.jpg") }, hidden: false, version: 1 }];
      const lines: string[] = [];
      const downloadImage = async () => {
        throw new Error("offline");
      };
      const result = await exportRows(rows, { questionsDir: dir, validate, questionToFile, downloadImage, log: (l: string) => lines.push(l) });
      expect(result).toMatchObject({ written: 1, imagesCopied: [] });
      expect(await readFile(path.join(dir, "q-001.md"), "utf8")).not.toContain("file:");
      expect(lines.some((l) => l.includes("Couldn't copy the image of q-001 (offline)"))).toBe(true);
    });
  });
});
