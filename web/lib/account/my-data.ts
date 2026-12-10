/**
 * "Download my data" (task 39.11). The database function my_data() (migration 0033)
 * gathers everything stored about the signed-in person; this turns it into the file
 * they download.
 */

type JsonObject = { [key: string]: unknown };

function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** "libremedicine-my-data-2026-12-10.json", dated in UTC. */
export function myDataFilename(now: Date): string {
  return `libremedicine-my-data-${now.toISOString().slice(0, 10)}.json`;
}

/**
 * The file's contents: a short note on what it is, when it was made, then the data,
 * with a public address added to each uploaded image so it can be opened.
 */
export function buildMyDataFile(
  data: unknown,
  now: Date,
  origin: string,
  imageUrl: (path: string) => string,
): JsonObject {
  const body: JsonObject = isObject(data) ? { ...data } : {};
  if (Array.isArray(body.uploaded_images)) {
    body.uploaded_images = body.uploaded_images.map((image) =>
      isObject(image) && typeof image.path === "string" ? { ...image, url: imageUrl(image.path) } : image,
    );
  }
  return {
    about:
      `Everything LibreMedicine stores about your account, as listed in its privacy notice (${origin}/privacy). ` +
      `A question opens at ${origin}/questions/<question_id>.`,
    exported_at: now.toISOString(),
    ...body,
  };
}
