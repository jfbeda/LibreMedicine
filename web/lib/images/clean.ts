import { MAX_IMAGE_BYTES } from "./image";

/**
 * Removing hidden data from uploads (task 21.3). Phone photos carry EXIF data,
 * often including the GPS location where they were taken. Redrawing the picture
 * on a canvas and saving it again produces a new file with only the pixels: no
 * EXIF, no location, no camera details. The same step shrinks large photos so
 * they fit the 1 MB limit.
 *
 * Runs in the browser, before upload, so the original file never leaves the device.
 */

/** Largest side, in pixels, tried when a picture is too big for 1 MB as it is. */
const STEP_DOWN_SIDES = [2400, 1800, 1400, 1000];

/** True if the bytes contain an EXIF block (JPEG APP1 "Exif", or the same signature inside PNG or WebP). */
export function hasExif(bytes: Uint8Array): boolean {
  // "Exif\0\0" is how an EXIF block starts in JPEG, and WebP/PNG EXIF chunks commonly carry it too.
  const sig = [0x45, 0x78, 0x69, 0x66, 0x00, 0x00];
  outer: for (let i = 0; i <= bytes.length - sig.length; i++) {
    for (let j = 0; j < sig.length; j++) if (bytes[i + j] !== sig[j]) continue outer;
    return true;
  }
  // PNG stores EXIF in an "eXIf" chunk, which needn't start with the signature.
  const chunk = [0x65, 0x58, 0x49, 0x66];
  outer2: for (let i = 0; i <= bytes.length - chunk.length; i++) {
    for (let j = 0; j < chunk.length; j++) if (bytes[i + j] !== chunk[j]) continue outer2;
    return true;
  }
  return false;
}

/** The size to draw at: the original, or scaled so the longest side is at most `maxSide`. */
export function fitWithin(width: number, height: number, maxSide: number | null): { width: number; height: number } {
  if (!maxSide || Math.max(width, height) <= maxSide) return { width, height };
  const scale = maxSide / Math.max(width, height);
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * A clean copy of the image: same picture (turned the right way up), no hidden data,
 * at most 1 MB. Keeps PNG and WebP where they fit, otherwise saves as JPEG, scaling
 * down step by step if needed. Throws a plain-English error if it can't.
 */
export async function cleanImage(file: Blob): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    // "from-image" applies the photo's rotation before the EXIF data is dropped.
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("That image couldn't be read. Try saving it as a JPEG or PNG first.");
  }
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Your browser couldn't prepare the image. Try another browser.");

  const attempts: { type: string; quality?: number; maxSide: number | null }[] = [
    ...(file.type === "image/png" ? [{ type: "image/png", maxSide: null }] : []),
    ...(file.type === "image/webp" ? [{ type: "image/webp", quality: 0.9, maxSide: null }] : []),
    { type: "image/jpeg", quality: 0.9, maxSide: null },
    ...STEP_DOWN_SIDES.map((maxSide) => ({ type: "image/jpeg", quality: 0.85, maxSide })),
  ];

  try {
    for (const attempt of attempts) {
      const size = fitWithin(bitmap.width, bitmap.height, attempt.maxSide);
      canvas.width = size.width;
      canvas.height = size.height;
      if (attempt.type === "image/jpeg") {
        // JPEG has no transparency: put see-through parts on white, not black.
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, size.width, size.height);
      } else {
        context.clearRect(0, 0, size.width, size.height);
      }
      context.drawImage(bitmap, 0, 0, size.width, size.height);
      const blob = await toBlob(canvas, attempt.type, attempt.quality);
      // A browser that can't write a type quietly writes PNG instead; skip those.
      if (blob && blob.type === attempt.type && blob.size > 0 && blob.size <= MAX_IMAGE_BYTES) return blob;
    }
  } finally {
    bitmap.close();
  }
  throw new Error("That image is too large even after shrinking it. Try cropping it first.");
}
