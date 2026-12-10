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
 * - Questions an admin deleted (task 24.8) are not written, and their files are removed.
 * - Questions that would fail the validator (for example an image saved before image
 *   credits, task 21.3) are skipped and named, with what's missing (task 21.7).
 * - Each question's uploaded image is copied into ../questions/images/ and the file
 *   points at the copy with image.file; copies no question uses any more are removed
 *   (task 39.12). Only images in this project's storage are downloaded.
 * Needs Node 22.6+ (it loads the TypeScript file writer directly).
 */
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { exportRows, loadValidator } from "./export-check.mjs";

const WEB = path.resolve(import.meta.dirname, "..");
const QUESTIONS = path.resolve(WEB, "..", "questions");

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
  const validate = await loadValidator(path.resolve(WEB, "..", "schema", "question.schema.json"));

  // Questions an admin deleted (24.8). Before migration 0021 the table doesn't exist: none.
  const delRes = await fetch(`${url}/rest/v1/deleted_questions?select=question_id`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  const deletedIds = new Set(delRes.ok ? (await delRes.json()).map((r) => r.question_id) : []);
  if (!delRes.ok) console.log("Deleted questions couldn't be read (migration 0021 may not have run); none removed.");

  const storage = `${url.replace(/\/+$/, "")}/storage/v1/object/public/question-images/`;
  async function downloadImage(imageUrl) {
    if (!imageUrl.startsWith(storage)) throw new Error("not in this project's storage");
    const imgRes = await fetch(imageUrl);
    if (!imgRes.ok) throw new Error(`download failed (${imgRes.status})`);
    return Buffer.from(await imgRes.arrayBuffer());
  }

  const { written, unchanged, skipped, hidden, removed, imagesCopied, imagesRemoved } = await exportRows(rows, {
    questionsDir: QUESTIONS,
    validate,
    questionToFile,
    deletedIds,
    downloadImage,
  });

  console.log(`\n${written} written, ${unchanged} unchanged, ${skipped.length} skipped, ${removed.length} removed.`);
  if (imagesCopied.length || imagesRemoved.length)
    console.log(`Images: ${imagesCopied.length} copied, ${imagesRemoved.length} removed (questions/images/).`);
  if (skipped.length) console.log("Skipped questions stay as they are in the database; fix them on the site and export again.");
  if (hidden.length) console.log(`Hidden on the site (not exported; remove by hand if you want): ${hidden.join(", ")}`);
  if (written || removed.length || imagesCopied.length || imagesRemoved.length)
    console.log("Next: run the validator, then review and commit the changes in questions/ (images included).");
}

main().catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
