/**
 * Checks for `npm run export-questions` (task 21.7): a database row is written to
 * questions/ only if its content passes the shared schema and the same id and answer
 * checks the build applies to question files (lib/questions/parse.ts), so an export
 * never produces a file that fails the validator or CI.
 *
 * Plain JavaScript (not TypeScript) so the export script can load it with Node alone.
 * The writing loop lives here too, so it can be tested with fake rows.
 */
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { parse as parseYaml } from "yaml";

const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
/** An image uploaded to this project's storage (see lib/images/image.ts). */
const UPLOADED = /\/storage\/v1\/object\/public\/question-images\/[0-9a-f-]{36}\/([a-z0-9]{16}\.(?:jpg|png|webp))$/;
/** The name of an image copy in questions/images/, as the schema allows for image.file. */
const COPY_NAME = /^[a-z0-9]+(-[a-z0-9]+)*\.(jpg|png|webp)$/;

/** A validator for schema/question.schema.json, built as compileQuestionSchema() does. */
export async function loadValidator(schemaPath) {
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  addFormats(ajv);
  return ajv.compile(JSON.parse(await readFile(schemaPath, "utf8")));
}

/**
 * Plain-English problems with one row's content ([] if it can be exported). Missing
 * fields of the same object are grouped, e.g. "image needs source, author, licence".
 */
export function exportProblems(row, validate) {
  const content = row.content;
  if (!ID.test(row.id) || content?.id !== row.id) return ["content id doesn't match"];
  const problems = [];
  if (!validate(content)) {
    const missing = new Map();
    for (const e of validate.errors ?? []) {
      const where = e.instancePath.replace(/^\//, "").replaceAll("/", ".") || "question";
      if (e.keyword === "required") {
        missing.set(where, [...(missing.get(where) ?? []), e.params.missingProperty]);
      } else if (!["if", "then", "else", "anyOf", "oneOf", "allOf"].includes(e.keyword)) {
        problems.push(`${where} ${e.message}`);
      }
    }
    for (const [where, fields] of missing) problems.unshift(`${where} needs ${[...new Set(fields)].join(", ")}`);
    if (problems.length === 0) problems.push("doesn't match the question format");
  }
  if (content.options && typeof content.options === "object" && !(content.answer in content.options)) {
    problems.push(`answer "${content.answer}" is not one of the options`);
  }
  return [...new Set(problems)];
}

/** The line printed for a skipped question. */
export function skippedLine(id, problems) {
  const credit = problems.some((p) => p.startsWith("image")) ? "; add the credit on the site" : "; fix it on the site";
  return `Skipped ${id}: ${problems.join("; ")}${credit}`;
}

/**
 * The name of the repository's copy of a question's uploaded image (task 39.12):
 * "<question id>-<file name in storage>", so a new upload gets a new name and the
 * old copy is cleaned up. null for an address that isn't an upload to this project.
 */
export function imageCopyName(id, url) {
  if (!ID.test(id) || typeof url !== "string") return null;
  const m = UPLOADED.exec(url);
  return m ? `${id}-${m[1]}` : null;
}

/**
 * The image copies (file names in questions/images/) that question files point at,
 * or null if any question file can't be read, so nothing is deleted on a guess.
 */
export async function usedImageCopies(questionsDir) {
  const used = new Set();
  for (const name of await readdir(questionsDir)) {
    if (!name.endsWith(".md") || name.startsWith("_")) continue;
    const text = await readFile(path.join(questionsDir, name), "utf8");
    const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
    if (!m) continue; // README.md, LICENSE.md: not questions
    let data;
    try {
      data = parseYaml(m[1]);
    } catch {
      return null;
    }
    const file = data?.image?.file;
    if (typeof file === "string" && file.startsWith("images/")) used.add(file.slice("images/".length));
  }
  return used;
}

/** The notes after a file's front matter ("" if none). */
export function notesOf(text) {
  const m = /^---\r?\n[\s\S]*?\r?\n---[ \t]*\r?\n?([\s\S]*)$/.exec(text);
  return m ? m[1] : "";
}

/**
 * Writes each visible, valid row to questionsDir/<id>.md (keeping an existing file's
 * notes), skips and names rows that would fail the validator, and lists hidden rows.
 * Questions an admin deleted (24.8, `deletedIds`) are never written, and their files
 * are removed, whether they were site questions or only ever files.
 *
 * With `downloadImage` (url => bytes), each uploaded image is also copied into
 * questionsDir/images/ and the file points at it with image.file (task 39.12); then
 * copies no question file points at any more are removed.
 *
 * @param {any[]} rows
 * @param {{
 *   questionsDir: string,
 *   validate: any,
 *   questionToFile: any,
 *   deletedIds?: Set<string>,
 *   downloadImage?: (url: string) => Promise<Uint8Array>,
 *   log?: (line: string) => void,
 * }} options
 */
export async function exportRows(
  rows,
  { questionsDir, validate, questionToFile, deletedIds = new Set(), downloadImage, log = console.log },
) {
  const result = {
    written: 0,
    unchanged: 0,
    skipped: [],
    hidden: [],
    removed: [],
    imagesCopied: [],
    imagesRemoved: [],
  };
  const imagesDir = path.join(questionsDir, "images");
  for (const row of rows) {
    if (deletedIds.has(row.id)) continue;
    if (row.hidden) {
      result.hidden.push(row.id);
      continue;
    }
    const problems = exportProblems(row, validate);
    if (problems.length) {
      log(skippedLine(row.id, problems));
      result.skipped.push(row.id);
      continue;
    }
    const content = downloadImage ? await withImageCopy(row, imagesDir, downloadImage, result, log) : row.content;
    const file = path.join(questionsDir, `${row.id}.md`);
    const existing = existsSync(file) ? await readFile(file, "utf8") : null;
    const text = questionToFile(content, existing ? notesOf(existing) : "");
    if (existing === text) {
      result.unchanged++;
      continue;
    }
    await writeFile(file, text, "utf8");
    log(`${existing ? "Updated" : "Added"} questions/${row.id}.md (version ${row.version})`);
    result.written++;
  }
  for (const id of [...deletedIds].sort()) {
    if (!ID.test(id)) continue; // never build a path from anything but a plain id
    const file = path.join(questionsDir, `${id}.md`);
    if (!existsSync(file)) continue;
    await rm(file);
    log(`Removed questions/${id}.md (deleted by an admin)`);
    result.removed.push(id);
  }
  if (downloadImage && existsSync(imagesDir)) {
    const used = await usedImageCopies(questionsDir);
    if (!used) {
      log("A question file couldn't be read, so no unused images were removed.");
    } else {
      for (const name of (await readdir(imagesDir)).sort()) {
        if (!COPY_NAME.test(name) || used.has(name)) continue;
        await rm(path.join(imagesDir, name));
        log(`Removed questions/images/${name} (no question uses it)`);
        result.imagesRemoved.push(name);
      }
    }
  }
  return result;
}

/** The row's content with image.file pointing at its copy, downloading the copy if it's new. */
async function withImageCopy(row, imagesDir, downloadImage, result, log) {
  const image = row.content.image;
  const name = imageCopyName(row.id, image?.url);
  if (!name) return row.content;
  const target = path.join(imagesDir, name);
  if (!existsSync(target)) {
    try {
      const bytes = await downloadImage(image.url);
      await mkdir(imagesDir, { recursive: true });
      await writeFile(target, bytes);
    } catch (e) {
      log(`Couldn't copy the image of ${row.id} (${e?.message ?? e}); written without image.file, try again later.`);
      return row.content;
    }
    log(`Copied questions/images/${name}`);
    result.imagesCopied.push(name);
  }
  return { ...row.content, image: { ...image, file: `images/${name}` } };
}
