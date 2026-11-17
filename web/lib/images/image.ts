/**
 * One image per question (task 16.8): small JPEG, PNG or WebP files in the public
 * Supabase Storage bucket "question-images". Limits are also set on the bucket
 * itself (migration 0011), so they hold even if someone skips the website.
 */

export const IMAGE_BUCKET = "question-images";
export const MAX_IMAGE_BYTES = 1024 * 1024; // 1 MB
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_ALT_LENGTH = 300;

const EXTENSIONS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export type QuestionImage = { url: string; alt: string };

/** Checks a chosen file before upload. Returns a plain-English problem, or null if fine. */
export function checkImageFile(file: { size: number; type: string }): string | null {
  if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return "Use a JPEG, PNG or WebP image.";
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return `That image is ${(file.size / (1024 * 1024)).toFixed(1)} MB. The limit is 1 MB: try a smaller or compressed version.`;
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
export function imageProblems(image: QuestionImage | null | undefined, supabaseUrl: string | undefined): string[] {
  if (!image) return [];
  return supabaseUrl && isAllowedImageUrl(image.url, supabaseUrl)
    ? []
    : ["Upload the image again: it isn't stored here."];
}
