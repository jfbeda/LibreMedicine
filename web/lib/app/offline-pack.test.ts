import { describe, expect, it } from "vitest";
import type { Question } from "@/lib/questions/types";
import {
  OFFLINE_QUEUE_MAX,
  PACK_REFRESH_MS,
  PACK_VERSION,
  packNeedsRefresh,
  parsePack,
  parseQueue,
  pickOfflineQuestions,
  toOfflineQuestion,
  toParagraphs,
} from "./offline-pack";

function question(id: string, extra: Partial<Question> = {}): Question {
  return {
    id,
    format_version: 1,
    stem: "A 54-year-old man has chest pain.\n\nWhat is the next step?",
    options: { A: "Aspirin", B: "ECG", C: "Discharge" },
    answer: "B",
    explanation: "\\correct comes first \\cite{1}.\nThen treat.\n\n\\answerC is unsafe.",
    tags: ["cardiology"],
    references: [{ title: "A guideline" }],
    author: "Anonymous",
    original_work: true,
    ...extra,
  } as Question;
}

describe("toParagraphs", () => {
  it("splits on blank lines, joins wrapped lines and shows citations in brackets", () => {
    expect(toParagraphs("One\ntwo \\cite{1,3}.\n\n\nThree")).toEqual(["One two [1, 3].", "Three"]);
    expect(toParagraphs("See \\cite[p. 3]{1}.")).toEqual(["See [1, p. 3]."]);
  });

  it("drops empty text", () => {
    expect(toParagraphs("  \n\n ")).toEqual([]);
  });
});

describe("toOfflineQuestion", () => {
  it("fills placeholders and keeps options in order", () => {
    expect(toOfflineQuestion(question("q1"))).toEqual({
      id: "q1",
      stem: ["A 54-year-old man has chest pain.", "What is the next step?"],
      options: [
        { letter: "A", text: "Aspirin" },
        { letter: "B", text: "ECG" },
        { letter: "C", text: "Discharge" },
      ],
      answer: "B",
      explanation: ["B comes first [1]. Then treat.", "C is unsafe."],
      reasons: {},
    });
  });

  it("keeps each option's reason, with placeholders filled", () => {
    const q = question("q1", { option_explanations: { A: "Not before \\correct.", B: "Right.", D: "No such option" } });
    expect(toOfflineQuestion(q)?.reasons).toEqual({ A: "Not before B.", B: "Right." });
  });

  it("skips questions with an image", () => {
    const q = question("q1", { image: { url: "x.png", alt: "x" } as Question["image"] });
    expect(toOfflineQuestion(q)).toBeNull();
  });
});

describe("pickOfflineQuestions", () => {
  const qs = [question("a"), question("b"), question("c"), question("d")];
  const rank = (id: string) => ({ a: 1, b: 4, c: 3, d: 2 })[id] ?? 0;

  it("puts unanswered questions first, each group best-ranked first", () => {
    expect(pickOfflineQuestions(qs, rank, new Set(["b"])).map((q) => q.id)).toEqual(["c", "d", "a", "b"]);
  });

  it("stops at the count and skips questions with images", () => {
    const withImage = [question("e", { image: { url: "x.png", alt: "x" } as Question["image"] }), ...qs];
    const best = (id: string) => (id === "e" ? 99 : rank(id));
    expect(pickOfflineQuestions(withImage, best, new Set(), 2).map((q) => q.id)).toEqual(["b", "c"]);
  });
});

describe("parsePack and packNeedsRefresh", () => {
  const pack = JSON.stringify({ version: PACK_VERSION, user: "u1", savedAt: 1000, questions: [] });

  it("reads a pack in the current format", () => {
    expect(parsePack(pack)?.user).toBe("u1");
  });

  it.each([null, "", "not json", JSON.stringify({ version: 99, user: "u1", savedAt: 1, questions: [] })])(
    "rejects %j",
    (raw) => {
      expect(parsePack(raw)).toBeNull();
    },
  );

  it("refreshes a missing, old or someone else's pack, not a fresh one", () => {
    expect(packNeedsRefresh(null, "u1", 2000)).toBe(true);
    expect(packNeedsRefresh(pack, "u2", 2000)).toBe(true);
    expect(packNeedsRefresh(pack, "u1", 1000 + PACK_REFRESH_MS + 1)).toBe(true);
    expect(packNeedsRefresh(pack, "u1", 2000)).toBe(false);
  });
});

describe("parseQueue", () => {
  it("keeps well-formed answers, the first per question", () => {
    const raw = JSON.stringify([
      { id: "q1", chosen: "A", user: "u1" },
      { id: "q1", chosen: "B", user: "u1" },
      { id: "q2", chosen: "E", user: "u1" },
    ]);
    expect(parseQueue(raw)).toEqual([
      { id: "q1", chosen: "A", user: "u1" },
      { id: "q2", chosen: "E", user: "u1" },
    ]);
  });

  it("drops malformed entries", () => {
    expect(
      parseQueue([
        null,
        { id: "", chosen: "A", user: "u1" },
        { id: "q1", chosen: "F", user: "u1" },
        { id: "q2", chosen: "a", user: "u1" },
        { id: "q3", chosen: "A" },
        { id: 4, chosen: "A", user: "u1" },
        { id: "q5", chosen: "C", user: "u1" },
      ]),
    ).toEqual([{ id: "q5", chosen: "C", user: "u1" }]);
  });

  it.each([null, undefined, "not json", "{}", 7])("is empty for %j", (raw) => {
    expect(parseQueue(raw)).toEqual([]);
  });

  it("keeps at most OFFLINE_QUEUE_MAX answers", () => {
    const many = Array.from({ length: OFFLINE_QUEUE_MAX + 5 }, (_, i) => ({ id: `q${i}`, chosen: "A", user: "u1" }));
    expect(parseQueue(many)).toHaveLength(OFFLINE_QUEUE_MAX);
  });
});
