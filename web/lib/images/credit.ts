/**
 * Image credits (task 21.3). Every image in a question records what Creative
 * Commons' "title, author, source, licence" practice asks for, plus any changes,
 * so images (for example from Wikimedia Commons) are used lawfully.
 *
 * Two routes:
 *  - own work: the writer made it and releases it under CC BY-SA 4.0, like the question;
 *  - external: someone else's image under a licence that allows reuse and changes.
 */

export type ImageLicence =
  | "public-domain"
  | "CC0-1.0"
  | "CC-BY-2.0"
  | "CC-BY-2.5"
  | "CC-BY-3.0"
  | "CC-BY-4.0"
  | "CC-BY-SA-2.0"
  | "CC-BY-SA-2.5"
  | "CC-BY-SA-3.0"
  | "CC-BY-SA-4.0";

/** Licences that allow reuse and changes, with their names and official pages. */
export const IMAGE_LICENCES: { id: ImageLicence; label: string; url: string }[] = [
  { id: "public-domain", label: "Public domain", url: "https://creativecommons.org/publicdomain/mark/1.0/" },
  { id: "CC0-1.0", label: "CC0 1.0", url: "https://creativecommons.org/publicdomain/zero/1.0/" },
  { id: "CC-BY-4.0", label: "CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/" },
  { id: "CC-BY-3.0", label: "CC BY 3.0", url: "https://creativecommons.org/licenses/by/3.0/" },
  { id: "CC-BY-2.5", label: "CC BY 2.5", url: "https://creativecommons.org/licenses/by/2.5/" },
  { id: "CC-BY-2.0", label: "CC BY 2.0", url: "https://creativecommons.org/licenses/by/2.0/" },
  { id: "CC-BY-SA-4.0", label: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/" },
  { id: "CC-BY-SA-3.0", label: "CC BY-SA 3.0", url: "https://creativecommons.org/licenses/by-sa/3.0/" },
  { id: "CC-BY-SA-2.5", label: "CC BY-SA 2.5", url: "https://creativecommons.org/licenses/by-sa/2.5/" },
  { id: "CC-BY-SA-2.0", label: "CC BY-SA 2.0", url: "https://creativecommons.org/licenses/by-sa/2.0/" },
];

export const OWN_WORK_LICENCE: ImageLicence = "CC-BY-SA-4.0";
export const MAX_CREDIT_LENGTH = 200;
export const MAX_IMAGE_NOTE_LENGTH = 300;

/** The image as stored in a question (schema/question.schema.json). */
export type QuestionImage = {
  url: string;
  /** A description from before task 24.4, kept but never shown (see QUESTION_IMAGE_ALT). */
  alt?: string;
  source: "own-work" | "external";
  author: string;
  licence: ImageLicence;
  source_url?: string;
  title?: string;
  changes?: string;
  privacy_confirmed: true;
  /**
   * In question files only: the repository's copy of the image, relative to questions/
   * (e.g. "images/abc-123-xyz.jpg"), written by `npm run export-questions` (task 39.12).
   * The site always shows `url`.
   */
  file?: string;
};

/**
 * An image saved before credits existed (only possible for site questions). It
 * still shows, with a note asking editors to add the credit; never stored like this.
 */
export type LegacyQuestionImage = { url: string; alt?: string; credit_missing: true };

export function isLegacyImage(image: QuestionImage | LegacyQuestionImage): image is LegacyQuestionImage {
  return "credit_missing" in image;
}

/** Questions whose image was saved before credits and still needs one (task 21.8), in the order given. */
export function questionsNeedingImageCredit<Q extends { image?: QuestionImage | LegacyQuestionImage }>(questions: Q[]): Q[] {
  return questions.filter((q) => q.image !== undefined && isLegacyImage(q.image));
}

/** What the form collects for an image (strings and ticks, straight from the form). */
export type ImageInput = {
  url: string;
  source: "" | "own-work" | "external";
  author: string;
  licence: string;
  sourceUrl: string;
  title: string;
  changes: string;
  /** Own work: "it's my own work and I release it under CC BY-SA 4.0". */
  ownWorkConfirmed: boolean;
  /** Both routes: nothing could identify a patient, or they consented in writing. */
  privacyConfirmed: boolean;
};

/** A freshly uploaded image: the writer still has to choose a route and give the credit. */
export function newImageInput(url: string): ImageInput {
  return {
    url,
    source: "",
    author: "",
    licence: "",
    sourceUrl: "",
    title: "",
    changes: "",
    ownWorkConfirmed: false,
    privacyConfirmed: false,
  };
}

const isLicence = (id: string): id is ImageLicence => IMAGE_LICENCES.some((l) => l.id === id);
const HTTPS = /^https:\/\/\S+$/;

/** Plain-English problems with an image's credit and confirmations; empty means fine. */
export function imageCreditProblems(image: ImageInput): string[] {
  const problems: string[] = [];
  if (image.source === "own-work") {
    if (!image.ownWorkConfirmed)
      problems.push("Confirm the image is your own work and that you release it under CC BY-SA 4.0.");
  } else if (image.source === "external") {
    const author = image.author.trim();
    if (!author) problems.push("Say who made the image, as the source gives it.");
    else if (author.length > MAX_CREDIT_LENGTH)
      problems.push(`Keep the image's author under ${MAX_CREDIT_LENGTH + 1} characters.`);
    if (!HTTPS.test(image.sourceUrl.trim()))
      problems.push("Give the image's source page, starting with https:// (for example its Wikimedia Commons page).");
    if (!isLicence(image.licence)) problems.push("Choose the image's licence from the list.");
    if (image.title.trim().length > MAX_IMAGE_NOTE_LENGTH)
      problems.push(`Keep the image's title under ${MAX_IMAGE_NOTE_LENGTH + 1} characters.`);
    if (image.changes.trim().length > MAX_IMAGE_NOTE_LENGTH)
      problems.push(`Keep "changes I made" under ${MAX_IMAGE_NOTE_LENGTH + 1} characters.`);
  } else {
    problems.push("Say whether you made the image yourself or it's someone else's.");
  }
  if (!image.privacyConfirmed)
    problems.push("Confirm the image can't identify a patient, or that the patient consented in writing.");
  return problems;
}

/**
 * The stored image. For own work, `ownWorkAuthor` is the credited name (the
 * writer's username, or "Anonymous"); the server decides it, never the browser.
 */
export function buildImage(image: ImageInput, ownWorkAuthor: string): QuestionImage {
  // No alt text is stored (task 24.4): every question image shows QUESTION_IMAGE_ALT.
  const base = { url: image.url };
  if (image.source === "own-work") {
    return { ...base, source: "own-work", author: ownWorkAuthor, licence: OWN_WORK_LICENCE, privacy_confirmed: true };
  }
  const title = image.title.trim();
  const changes = image.changes.trim();
  return {
    ...base,
    source: "external",
    author: image.author.trim(),
    licence: image.licence as ImageLicence,
    source_url: image.sourceUrl.trim(),
    ...(title ? { title } : {}),
    ...(changes ? { changes } : {}),
    privacy_confirmed: true,
  };
}

/**
 * A saved image back as form input, for editing. Its confirmations were given when it
 * was added, so they start ticked; an image with no credit yet starts unticked.
 */
export function imageToInput(image: QuestionImage | LegacyQuestionImage): ImageInput {
  if (isLegacyImage(image)) return newImageInput(image.url);
  return {
    url: image.url,
    source: image.source,
    author: image.source === "external" ? image.author : "",
    licence: image.licence,
    sourceUrl: image.source_url ?? "",
    title: image.title ?? "",
    changes: image.changes ?? "",
    ownWorkConfirmed: image.source === "own-work",
    privacyConfirmed: true,
  };
}

/** "Wikimedia Commons" for Commons pages, otherwise the site's host name ("radiopaedia.org"). */
export function sourceName(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    return host === "commons.wikimedia.org" ? "Wikimedia Commons" : host;
  } catch {
    return "source";
  }
}

export type CreditLine = {
  title?: string;
  author: string;
  licence: { label: string; url: string };
  source?: { name: string; url: string };
  ownWork: boolean;
  changes?: string;
};

/**
 * The parts of the credit shown under an image, e.g.
 * "Image: “Chest X-ray” by Jane Doe, CC BY-SA 4.0, via Wikimedia Commons (cropped)".
 */
export function creditLine(image: QuestionImage): CreditLine {
  const licence = IMAGE_LICENCES.find((l) => l.id === image.licence) ?? IMAGE_LICENCES[0];
  return {
    ...(image.title ? { title: image.title } : {}),
    author: image.author,
    licence: { label: licence.label, url: licence.url },
    ...(image.source === "external" && image.source_url
      ? { source: { name: sourceName(image.source_url), url: image.source_url } }
      : {}),
    ownWork: image.source === "own-work",
    ...(image.changes ? { changes: image.changes } : {}),
  };
}

/** The credit as plain text, for tests and for places that can't show links. */
export function creditText(image: QuestionImage): string {
  const c = creditLine(image);
  return [
    "Image: ",
    c.title ? `“${c.title}” by ` : "",
    c.author,
    ", ",
    c.licence.label,
    c.ownWork ? " (own work)" : "",
    c.source ? `, via ${c.source.name}` : "",
    c.changes ? ` (${c.changes})` : "",
  ].join("");
}
