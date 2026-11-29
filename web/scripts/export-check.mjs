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
import { readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";

const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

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
 */
export async function exportRows(
  rows,
  { questionsDir, validate, questionToFile, deletedIds = new Set(), log = console.log },
) {
  const result = { written: 0, unchanged: 0, skipped: [], hidden: [], removed: [] };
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
    const file = path.join(questionsDir, `${row.id}.md`);
    const existing = existsSync(file) ? await readFile(file, "utf8") : null;
    const text = questionToFile(row.content, existing ? notesOf(existing) : "");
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
  return result;
}
