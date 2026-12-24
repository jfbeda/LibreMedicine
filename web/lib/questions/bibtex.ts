/**
 * Reading pasted BibTeX into reference boxes (41.6). Pure, so it's tested without a browser.
 *
 * Each entry becomes { title, publisher, year, url } as the editor holds them:
 * - title: `title`
 * - publisher: `journal` for articles, otherwise `publisher`, `organization`, `institution`,
 *   `school` or `booktitle`, whichever comes first
 * - year: `year` (or the year at the start of `date`, as biblatex writes it), if four digits
 * - url: `url` if it's https, otherwise a link built from `doi` (https://doi.org/…)
 * LaTeX in values is tidied: braces dropped, common accents turned into letters (\'e → é),
 * \& → &, -- → –, ~ → space. @string, @preamble and @comment blocks are skipped (string
 * abbreviations aren't expanded). Anything that can't be read is reported, never dropped silently.
 */

export type BibReference = { title: string; publisher: string; year: string; url: string };

export type BibResult = {
  references: BibReference[];
  /** One message per entry or piece of text that couldn't be used. */
  problems: string[];
};

const SKIPPED_TYPES = new Set(["string", "preamble", "comment"]);
const PUBLISHER_FIELDS = ["publisher", "organization", "institution", "school", "booktitle"];
const ACCENTS: Record<string, string> = {
  "'": "\u0301",
  "`": "\u0300",
  "^": "\u0302",
  '"': "\u0308",
  "~": "\u0303",
  "=": "\u0304",
  ".": "\u0307",
  u: "\u0306",
  v: "\u030C",
  H: "\u030B",
  c: "\u0327",
};
const LETTERS: Record<string, string> = { ss: "ß", ae: "æ", AE: "Æ", oe: "œ", OE: "Œ", o: "ø", O: "Ø", aa: "å", AA: "Å", l: "ł", L: "Ł", i: "ı" };

/** LaTeX in a field value made readable. */
export function tidyLatex(value: string): string {
  let s = value;
  // Accents: \'e, \'{e}, {\'e}, \c{c}, \v s.
  s = s.replace(/\{?\\(['`^"~=.])\s*\{?([A-Za-z])\}?\}?/g, (_m, accent: string, letter: string) => letter + ACCENTS[accent]);
  s = s.replace(/\{?\\([uvHc])(?:\s+|\{)([A-Za-z])\}?\}?/g, (_m, accent: string, letter: string) => letter + ACCENTS[accent]);
  s = s.replace(/\{?\\(ss|ae|AE|oe|OE|aa|AA|o|O|l|L|i)(?![A-Za-z])\}?\s?/g, (_m, name: string) => LETTERS[name]);
  s = s
    .replace(/\\&/g, "&")
    .replace(/\\%/g, "%")
    .replace(/\\\$/g, "$")
    .replace(/\\_/g, "_")
    .replace(/\\#/g, "#")
    .replace(/---/g, "—")
    .replace(/--/g, "–")
    .replace(/~/g, " ")
    // Any other command, such as \textit or \emph, keeps only its text.
    .replace(/\\[A-Za-z]+\*?\s*/g, "")
    .replace(/[{}]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return s.normalize("NFC");
}

/** Reads `{...}` from `text` at `start` (which must be "{"), allowing nested braces. Returns the inside and the index after. */
function readBraced(text: string, start: number): [string, number] | null {
  let depth = 0;
  for (let i = start; i < text.length; i++) {
    if (text[i] === "\\") {
      i++;
      continue;
    }
    if (text[i] === "{") depth++;
    else if (text[i] === "}") {
      depth--;
      if (depth === 0) return [text.slice(start + 1, i), i + 1];
    }
  }
  return null;
}

/** Reads `"..."` (braces inside may hold quotes). */
function readQuoted(text: string, start: number): [string, number] | null {
  let depth = 0;
  for (let i = start + 1; i < text.length; i++) {
    const c = text[i];
    if (c === "\\") {
      i++;
      continue;
    }
    if (c === "{") depth++;
    else if (c === "}") depth--;
    else if (c === '"' && depth === 0) return [text.slice(start + 1, i), i + 1];
  }
  return null;
}

/** The fields of one entry's body ("key, title = {...}, year = 2024"), lower-case names. */
function readFields(body: string): Map<string, string> | null {
  const fields = new Map<string, string>();
  const comma = body.indexOf(",");
  if (comma === -1) return fields; // a key and nothing else
  let i = comma + 1;
  while (i < body.length) {
    const nameMatch = /^\s*([A-Za-z][\w:-]*)\s*=\s*/.exec(body.slice(i));
    if (!nameMatch) {
      if (/^[\s,]*$/.test(body.slice(i))) break;
      return null;
    }
    const name = nameMatch[1].toLowerCase();
    i += nameMatch[0].length;
    // A value may be several parts joined with #; abbreviations (@string names) are kept as written.
    let value = "";
    for (;;) {
      const c = body[i];
      let part: [string, number] | null;
      if (c === "{") part = readBraced(body, i);
      else if (c === '"') part = readQuoted(body, i);
      else {
        const bare = /^[^,#\s}]+/.exec(body.slice(i));
        part = bare ? [bare[0], i + bare[0].length] : null;
      }
      if (!part) return null;
      value += part[0];
      i = part[1];
      const hash = /^\s*#\s*/.exec(body.slice(i));
      if (!hash) break;
      i += hash[0].length;
    }
    fields.set(name, value);
    // Fields are separated by commas; anything else after a value is a mistake.
    const rest = /^\s*(,|$)/.exec(body.slice(i));
    if (!rest) return null;
    i += rest[0].length;
  }
  return fields;
}

/** A field's value tidied, or "" when missing. */
function field(fields: Map<string, string>, name: string): string {
  const v = fields.get(name);
  return v === undefined ? "" : tidyLatex(v);
}

function toReference(type: string, fields: Map<string, string>): BibReference {
  const title = field(fields, "title");
  const publisherFields = type === "article" ? ["journal", "journaltitle", ...PUBLISHER_FIELDS] : PUBLISHER_FIELDS;
  const publisher = publisherFields.map((f) => field(fields, f)).find(Boolean) ?? "";
  const yearText = field(fields, "year") || field(fields, "date");
  const year = /^(19|20|21)\d\d/.exec(yearText)?.[0] ?? "";
  const rawUrl = (fields.get("url") ?? "").replace(/[{}\s]/g, "").replace(/\\_/g, "_").replace(/\\%/g, "%");
  const doi = (fields.get("doi") ?? "")
    .replace(/[{}\s]/g, "")
    .replace(/\\_/g, "_")
    .replace(/^https?:\/\/(dx\.)?doi\.org\//i, "");
  const url = /^https:\/\/\S+$/.test(rawUrl) ? rawUrl : doi ? `https://doi.org/${doi}` : "";
  return { title, publisher, year, url };
}

/** Reads every entry in `text`. */
export function parseBibtex(text: string): BibResult {
  const references: BibReference[] = [];
  const problems: string[] = [];
  let i = 0;
  let found = 0;
  while (i < text.length) {
    const at = text.indexOf("@", i);
    if (at === -1) break;
    const head = /^@\s*([A-Za-z]+)\s*([{(])/.exec(text.slice(at));
    if (!head) {
      i = at + 1;
      continue;
    }
    const type = head[1].toLowerCase();
    const open = at + head[0].length - 1;
    // An entry in round brackets, @book( ... ), is read the same way as one in braces.
    const closed =
      head[2] === "{"
        ? readBraced(text, open)
        : (() => {
            const end = text.indexOf(")", open);
            return end === -1 ? null : ([text.slice(open + 1, end), end + 1] as [string, number]);
          })();
    if (!closed) {
      problems.push(`An entry starting “${text.slice(at, at + 40).trim()}” isn't closed (a } is missing).`);
      break;
    }
    i = closed[1];
    if (SKIPPED_TYPES.has(type)) continue;
    found++;
    const key = closed[0].split(",")[0].trim() || `entry ${found}`;
    const fields = readFields(closed[0]);
    if (!fields) {
      problems.push(`Couldn't read the fields of “${key}”. Check its commas and braces.`);
      continue;
    }
    const ref = toReference(type, fields);
    if (!ref.title && !ref.url) {
      problems.push(`“${key}” has no title, link or DOI, so it was left out.`);
      continue;
    }
    const givenUrl = (fields.get("url") ?? "").trim();
    if (givenUrl && !/^\{?\s*https:\/\//.test(givenUrl)) {
      problems.push(
        ref.url
          ? `“${key}”: its link doesn't start with https://, so its DOI link was used instead.`
          : `“${key}”: its link doesn't start with https://, so it was left out.`,
      );
    }
    references.push(ref);
  }
  if (found === 0 && problems.length === 0) {
    problems.push("No BibTeX entries found. An entry starts with something like @article{ or @book{.");
  }
  return { references, problems };
}

/**
 * Puts read references into the editor's rows: empty rows are filled first, then new rows
 * are added up to `max`. Returns the new rows and how many didn't fit.
 */
export function addToRows<R extends BibReference & { quote?: string; points?: { label: string; text: string }[] }>(
  rows: R[],
  found: BibReference[],
  max: number,
): { rows: (R | (BibReference & { quote: string }))[]; added: number; leftOver: number } {
  const isEmpty = (r: R) =>
    ![r.title, r.publisher, r.year, r.url, r.quote ?? "", ...(r.points ?? []).flatMap((p) => [p.label, p.text])].some((v) =>
      v.trim(),
    );
  const queue = [...found];
  const next: (R | (BibReference & { quote: string }))[] = rows.map((r) => {
    if (!isEmpty(r) || queue.length === 0) return r;
    return { ...r, ...queue.shift()! };
  });
  while (queue.length > 0 && next.length < max) next.push({ ...queue.shift()!, quote: "" });
  return { rows: next, added: found.length - queue.length, leftOver: queue.length };
}
