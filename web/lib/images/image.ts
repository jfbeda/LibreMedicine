/**
 * One image per question (task 16.8): small JPEG, PNG or WebP files in the public
 * Supabase Storage bucket "question-images". Limits are also set on the bucket
 * itself (migration 0011), so they hold even if someone skips the website.
 */

export const IMAGE_BUCKET = "question-images";
export const MAX_IMAGE_BYTES = 1024 * 1024; // 1 MB, for the cleaned file that is uploaded
/** Largest file accepted from the device: it's shrunk to 1 MB before upload (lib/images/clean.ts). */
export const MAX_SOURCE_BYTES = 15 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
/**
 * The alt text of every question image (task 24.4). Writers no longer describe images,
 * because descriptions tended to give the answer away; the stem should say anything a
 * reader needs. Stored `alt` values from before are kept in files but never shown.
 */
export const QUESTION_IMAGE_ALT = "Image for this question";

const EXTENSIONS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export type { QuestionImage } from "./credit";

/**
 * Checks a chosen file before it's cleaned and shrunk. Returns a plain-English
 * problem, or null if fine. (The cleaned copy must then be 1 MB or less.)
 */
export function checkImageFile(file: { size: number; type: string }): string | null {
  if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return "Use a JPEG, PNG or WebP image.";
  }
  if (file.size > MAX_SOURCE_BYTES) {
    return `That image is ${(file.size / (1024 * 1024)).toFixed(1)} MB. The limit is 15 MB: try a smaller version.`;
  }
  if (file.size === 0) return "That file is empty.";
  return null;
}

/** Storage path for a new upload: "<user id>/<random>.<ext>" (users may only write in their own folder). */
export function imagePath(userId: string, type: string, random: () => number = Math.random): string {
  const name = Array.from({ length: 16 }, () => "abcdefghijklmnopqrstuvwxyz0123456789"[Math.floor(random() * 36)]).join(
    "",
  );
  return `${userId}/${name}.${EXTENSIONS[type] ?? "img"}`;
}

/** The public URL prefix for images in this project's bucket. */
export function imageUrlPrefix(supabaseUrl: string): string {
  return `${supabaseUrl.replace(/\/+$/, "")}/storage/v1/object/public/${IMAGE_BUCKET}/`;
}

/** The storage path ("<user id>/<file>") of an image in this project's bucket, or null for any other address. */
export function imageObjectPath(url: string): string | null {
  const match = /\/storage\/v1\/object\/public\/question-images\/([0-9a-f-]{36}\/[a-z0-9]{16}\.(?:jpg|png|webp))$/.exec(url);
  return match ? match[1] : null;
}

/** True only for images stored in this project's bucket (no outside images, which could track readers). */
export function isAllowedImageUrl(url: string, supabaseUrl: string): boolean {
  const prefix = imageUrlPrefix(supabaseUrl);
  if (!url.startsWith(prefix)) return false;
  const rest = url.slice(prefix.length);
  return /^[0-9a-f-]{36}\/[a-z0-9]{16}\.(jpg|png|webp)$/.test(rest);
}

/**
 * Server-side check for an attached image: it must be stored in this project's bucket.
 * (The text description is checked with the rest of the form, in submissionProblems.)
 */
export function imageProblems(image: { url: string } | null | undefined, supabaseUrl: string | undefined): string[] {
  if (!image) return [];
  return supabaseUrl && isAllowedImageUrl(image.url, supabaseUrl)
    ? []
    : ["Upload the image again: it isn't stored here."];
}
