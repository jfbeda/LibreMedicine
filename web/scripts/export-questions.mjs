#!/usr/bin/env node
/**
 * Copies questions written or edited on the site into ../questions/*.md, so the
 * repository stays a complete, forkable copy of the bank (task 16.2).
 *
 * Usage (from web/):  npm run export-questions
 * Then check and commit:
 *   cd .. && .venv/bin/python scripts/validate_questions.py && git add questions && git commit
 *
 * - Reads bank_questions with the public anon key from web/.env.local (no login needed).
 * - Writes each visible question in the standard file format. If the file already
 *   exists, the notes below its front matter are kept.
 * - Hidden questions are listed but not written or deleted: decide by hand.
 * Needs Node 22.6+ (it loads the TypeScript file writer directly).
 */
import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const WEB = path.resolve(import.meta.dirname, "..");
const QUESTIONS = path.resolve(WEB, "..", "questions");
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

async function readEnv() {
  const env = { ...process.env };
  const file = path.join(WEB, ".env.local");
  if (existsSync(file)) {
    for (const line of (await readFile(file, "utf8")).split("\n")) {
      const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
      if (m && !env[m[1]]) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
  return env;
}

/** The notes after a file's front matter ("" if none). */
function notesOf(text) {
  const m = /^---\r?\n[\s\S]*?\r?\n---[ \t]*\r?\n?([\s\S]*)$/.exec(text);
  return m ? m[1] : "";
}

async function main() {
  const { questionToFile } = await import("../lib/github/question-file.ts");
  const env = await readEnv();
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const key = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key)
    throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in web/.env.local.");

  const res = await fetch(`${url}/rest/v1/bank_questions?select=id,content,hidden,version&order=id`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  if (!res.ok) throw new Error(`Could not read bank_questions (${res.status}): ${(await res.text()).slice(0, 200)}`);
  const rows = await res.json();

  let written = 0;
  let unchanged = 0;
  const hidden = [];
  for (const row of rows) {
    if (!ID.test(row.id) || row.content?.id !== row.id) {
      console.log(`Skipped ${row.id}: content id doesn't match`);
      continue;
    }
    if (row.hidden) {
      hidden.push(row.id);
      continue;
    }
    const file = path.join(QUESTIONS, `${row.id}.md`);
    const existing = existsSync(file) ? await readFile(file, "utf8") : null;
    const text = questionToFile(row.content, existing ? notesOf(existing) : "");
    if (existing === text) {
      unchanged++;
      continue;
    }
    await writeFile(file, text, "utf8");
    console.log(`${existing ? "Updated" : "Added"} questions/${row.id}.md (version ${row.version})`);
    written++;
  }

  console.log(`\n${written} written, ${unchanged} unchanged.`);
  if (hidden.length) console.log(`Hidden on the site (not exported; remove by hand if you want): ${hidden.join(", ")}`);
  if (written) console.log("Next: run the validator, then review and commit the changes in questions/.");
}

main().catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
