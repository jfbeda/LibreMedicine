import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { questionToFile } from "@/lib/github/question-file";
import { loadQuestionsFromDir, SCHEMA_PATH } from "@/lib/questions/load";
import { exportProblems, exportRows, loadValidator } from "./export-check.mjs";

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
});
