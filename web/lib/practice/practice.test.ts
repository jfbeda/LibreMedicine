import { describe, expect, it } from "vitest";
import type { Question } from "@/lib/questions/types";
import { describeCriteria, shortfallMessage, parseSessionCount, MAX_SESSION,
  HIGH_RANKING_MIN_SCORE,
  compactTagSets,
  countMatching,
  liveTagCounts,
  matchesTags,
  normalizeOptions,
  practiceUrl,
  seededRandom,
  selectQuestions,
  shuffle,
  type PracticeContext,
  type PracticeOptions,
} from "./select";
import { decodeSession, encodeSession, parseStartedAt, sessionPosition, sessionQuery } from "./session";

const q = (id: string, tags: string[], difficulty = 3): Question =>
  ({ id, tags, difficulty_estimate: difficulty }) as Question;

const bank = [
  q("cardio-1", ["cardiovascular"], 2),
  q("cardio-2", ["cardiovascular"], 4),
  q("resp-1", ["respiratory"], 1),
  q("resp-2", ["respiratory"], 5),
  q("presc-1", ["prescribing", "emergency-medicine"], 3),
];

const emptyContext: PracticeContext = { latestCorrect: new Map(), ratingStats: new Map(), level: new Map() };
const options = (o: Partial<PracticeOptions> = {}): PracticeOptions => ({
  topics: [],
  match: "any",
  filter: "any",
  minLevel: 1,
  maxLevel: 5,
  count: 10,
  order: "bank",
  ...o,
});

describe("selectQuestions", () => {
  it("takes the whole bank by default, in id order for bank order", () => {
    expect(selectQuestions(bank, options(), emptyContext)).toEqual([
      "cardio-1",
      "cardio-2",
      "presc-1",
      "resp-1",
      "resp-2",
    ]);
  });

  it("filters by one or more tags (any of them by default)", () => {
    expect(selectQuestions(bank, options({ topics: ["respiratory"] }), emptyContext)).toEqual(["resp-1", "resp-2"]);
    expect(selectQuestions(bank, options({ topics: ["respiratory", "emergency-medicine"] }), emptyContext)).toEqual([
      "presc-1",
      "resp-1",
      "resp-2",
    ]);
  });

  it("filters by any tag, not only specialties (20.3)", () => {
    const tagged = [...bank, q("resp-3", ["respiratory", "asthma"]), q("paeds-1", ["paediatrics", "asthma"])];
    const chosen = normalizeOptions({ topics: ["asthma"] }, ["asthma", "respiratory"]);
    expect(selectQuestions(tagged, chosen, emptyContext).sort()).toEqual(["paeds-1", "resp-3"]);
  });

  it("filters by difficulty, using measured levels when known", () => {
    expect(selectQuestions(bank, options({ minLevel: 4, maxLevel: 5 }), emptyContext)).toEqual(["cardio-2", "resp-2"]);
    const measured = { ...emptyContext, level: new Map([["resp-1", 4.2]]) };
    expect(selectQuestions(bank, options({ minLevel: 4, maxLevel: 5 }), measured)).toContain("resp-1");
  });

  it("treats a question without a difficulty estimate as medium (24.3)", () => {
    const unestimated = { id: "new-1", tags: ["respiratory"] } as Question;
    const withNew = [...bank, unestimated];
    expect(selectQuestions(withNew, options({ minLevel: 3, maxLevel: 3 }), emptyContext).sort()).toEqual([
      "new-1",
      "presc-1",
    ]);
    expect(selectQuestions(withNew, options({ minLevel: 4, maxLevel: 5 }), emptyContext)).not.toContain("new-1");
    const measured = { ...emptyContext, level: new Map([["new-1", 4.6]]) };
    expect(selectQuestions(withNew, options({ minLevel: 4, maxLevel: 5 }), measured)).toContain("new-1");
  });

  it("keeps only unanswered or previously wrong questions", () => {
    const ctx = {
      ...emptyContext,
      latestCorrect: new Map([
        ["cardio-1", true],
        ["resp-1", false],
      ]),
    };
    expect(selectQuestions(bank, options({ filter: "unanswered" }), ctx)).toEqual(["cardio-2", "presc-1", "resp-2"]);
    expect(selectQuestions(bank, options({ filter: "wrong" }), ctx)).toEqual(["resp-1"]);
  });

  it("keeps only high-ranking questions, best first", () => {
    const ctx = {
      ...emptyContext,
      ratingStats: new Map([
        ["resp-2", { count: 40, meanStars: 4.6 }],
        ["cardio-1", { count: 60, meanStars: 4.9 }],
        ["presc-1", { count: 1, meanStars: 5 }], // too little evidence
      ]),
    };
    expect(selectQuestions(bank, options({ filter: "high-ranking" }), ctx)).toEqual(["cardio-1", "resp-2"]);
    expect(HIGH_RANKING_MIN_SCORE).toBeGreaterThan(0);
  });

  it("limits the session size", () => {
    expect(selectQuestions(bank, options({ count: 2 }), emptyContext)).toHaveLength(2);
  });

  it("leaves out zero-weight questions in random order and ranks bank order by quality", () => {
    const ctx = { ...emptyContext, weight: (id: string) => (id === "resp-2" ? 0 : 1) };
    expect(selectQuestions(bank, options({ order: "random" }), ctx, seededRandom(3))).not.toContain("resp-2");
    const rated = { ...emptyContext, ratingStats: new Map([["resp-2", { count: 50, meanStars: 4.8 }]]) };
    expect(selectQuestions(bank, options(), rated)[0]).toBe("resp-2");
  });

  it("shuffles in random order, reproducibly with a seed, without repeats", () => {
    const a = selectQuestions(bank, options({ order: "random" }), emptyContext, seededRandom(42));
    const b = selectQuestions(bank, options({ order: "random" }), emptyContext, seededRandom(42));
    expect(a).toEqual(b);
    expect(new Set(a).size).toBe(bank.length);
  });
});

describe("shuffle", () => {
  it("keeps every item", () => {
    expect(shuffle([1, 2, 3, 4, 5], seededRandom(1)).sort()).toEqual([1, 2, 3, 4, 5]);
  });
});

describe("any or all of the ticked tags (23.3)", () => {
  const tagged = [
    q("a", ["respiratory", "asthma", "paediatrics"]),
    q("b", ["respiratory", "asthma"]),
    q("c", ["paediatrics", "bronchiolitis"]),
    q("d", ["cardiovascular"]),
  ];

  it("with any, takes questions carrying at least one ticked tag", () => {
    const ids = selectQuestions(tagged, options({ topics: ["asthma", "paediatrics"], match: "any" }), emptyContext);
    expect(ids).toEqual(["a", "b", "c"]);
  });

  it("with all, takes only questions carrying every ticked tag", () => {
    const ids = selectQuestions(tagged, options({ topics: ["asthma", "paediatrics"], match: "all" }), emptyContext);
    expect(ids).toEqual(["a"]);
  });

  it("with all, can match nothing", () => {
    const ids = selectQuestions(tagged, options({ topics: ["cardiovascular", "asthma"], match: "all" }), emptyContext);
    expect(ids).toEqual([]);
  });

  it("matchesTags: no ticked tags means every question, in both modes", () => {
    expect(matchesTags(["x"], [], "all")).toBe(true);
    expect(matchesTags(["x"], [], "any")).toBe(true);
    expect(matchesTags(["x", "y"], ["x", "y"], "all")).toBe(true);
    expect(matchesTags(["x"], ["x", "y"], "all")).toBe(false);
  });

  it("counts matching questions from the compact tag lists", () => {
    const sets = compactTagSets(tagged);
    expect(sets.tags).toEqual(["respiratory", "asthma", "paediatrics", "bronchiolitis", "cardiovascular"]);
    expect(countMatching(sets, [], "all")).toBe(4);
    expect(countMatching(sets, ["asthma", "paediatrics"], "any")).toBe(3);
    expect(countMatching(sets, ["asthma", "paediatrics"], "all")).toBe(1);
    expect(countMatching(sets, ["cardiovascular", "asthma"], "all")).toBe(0);
  });

  it("live counts in 'all' mode: each tag shows what ticking it too would match (24.12)", () => {
    const sets = compactTagSets(tagged);
    const live = liveTagCounts(sets, ["respiratory"], "all")!;
    expect(Object.fromEntries(live)).toEqual({
      respiratory: 2, // a and b
      asthma: 2, // respiratory + asthma: a and b
      paediatrics: 1, // respiratory + paediatrics: a
      bronchiolitis: 0,
      cardiovascular: 0,
    });
    // Counts fall as more are ticked, down to zero.
    const two = liveTagCounts(sets, ["respiratory", "paediatrics"], "all")!;
    expect(two.get("respiratory")).toBe(1);
    expect(two.get("asthma")).toBe(1);
    expect(two.get("bronchiolitis")).toBe(0);
    expect(Object.fromEntries(liveTagCounts(sets, ["cardiovascular", "asthma"], "all")!)).toMatchObject({
      cardiovascular: 0,
      asthma: 0,
      respiratory: 0,
    });
  });

  it("live counts match the questions a session would pick", () => {
    const sets = compactTagSets(tagged);
    for (const chosen of [["asthma"], ["respiratory", "asthma"], ["paediatrics"]]) {
      const live = liveTagCounts(sets, chosen, "all")!;
      for (const tag of sets.tags) {
        const withTag = [...new Set([...chosen, tag])];
        const picked = selectQuestions(tagged, options({ topics: withTag, match: "all", count: 50 }), emptyContext);
        expect(live.get(tag), `${chosen} + ${tag}`).toBe(picked.length);
      }
    }
  });

  it("no live counts in 'any' mode or with nothing ticked (the normal totals show)", () => {
    const sets = compactTagSets(tagged);
    expect(liveTagCounts(sets, ["asthma"], "any")).toBeNull();
    expect(liveTagCounts(sets, [], "all")).toBeNull();
  });

  it("keeps the tags and the match in a shareable Practise address", () => {
    expect(practiceUrl([], "any")).toBe("/practice");
    expect(practiceUrl(["asthma"], "any")).toBe("/practice?tag=asthma");
    expect(practiceUrl(["asthma", "paediatrics"], "all")).toBe("/practice?tag=asthma&tag=paediatrics&match=all");
  });

  it("reads match from the form, any unless it says all", () => {
    expect(normalizeOptions({ match: "all" }, []).match).toBe("all");
    expect(normalizeOptions({ match: "everything" }, []).match).toBe("any");
    expect(normalizeOptions({}, []).match).toBe("any");
  });
});

describe("normalizeOptions", () => {
  const topics = ["cardiovascular", "respiratory"];
  it("fills sensible defaults", () => {
    expect(normalizeOptions({}, topics)).toEqual({
      topics: [],
      match: "any",
      filter: "any",
      minLevel: 1,
      maxLevel: 5,
      count: 10,
      order: "random",
      exam: "any",
      includeGeneral: false,
    });
  });

  it("drops unknown topics and filters, clamps numbers and swaps a reversed range", () => {
    expect(
      normalizeOptions(
        {
          topics: ["respiratory", "made-up", "respiratory"],
          filter: "everything",
          minLevel: 9,
          maxLevel: 2,
          count: 5000,
        },
        topics,
      ),
    ).toEqual({
      topics: ["respiratory"],
      match: "any",
      filter: "any",
      minLevel: 2,
      maxLevel: 5,
      count: MAX_SESSION,
      order: "random",
      exam: "any",
      includeGeneral: false,
    });
  });
});

describe("session URLs", () => {
  it("round-trips ids", () => {
    const ids = ["cardio-1", "resp-2"];
    expect(decodeSession(encodeSession(ids))).toEqual(ids);
  });

  it("drops invalid, unknown and repeated ids", () => {
    expect(decodeSession("cardio-1.BAD.resp-2.cardio-1.ghost-1", new Set(["cardio-1", "resp-2"]))).toEqual([
      "cardio-1",
      "resp-2",
    ]);
    expect(decodeSession(null)).toEqual([]);
  });

  it("builds a query string", () => {
    expect(sessionQuery(["a-1", "b-2"], 123)).toBe("session=a-1.b-2&t=123");
  });

  it("finds the position and next question", () => {
    expect(sessionPosition(["a", "b", "c"], "b")).toEqual({ index: 1, total: 3, nextId: "c" });
    expect(sessionPosition(["a", "b", "c"], "c")).toEqual({ index: 2, total: 3, nextId: null });
    expect(sessionPosition(["a"], "z")).toBeNull();
  });

  it("parses the start time safely", () => {
    expect(parseStartedAt("1700000000000")).toBe(1700000000000);
    expect(parseStartedAt("nope")).toBe(0);
    expect(parseStartedAt(null)).toBe(0);
  });
});

describe("choosing an exam (42.3)", () => {
  const exams = [
    { ...q("uk-1", ["a"]), exam: "UKMLA" },
    { ...q("plab-1", ["a"]), exam: "PLAB" },
    { ...q("gen-1", ["a"]), exam: "GENERAL" },
    q("none-1", ["a"]),
  ] as Question[];

  it("takes that exam's questions, plus general ones when ticked", () => {
    expect(selectQuestions(exams, options({ exam: "UKMLA", includeGeneral: true }), emptyContext).sort()).toEqual([
      "gen-1",
      "none-1",
      "uk-1",
    ]);
    expect(selectQuestions(exams, options({ exam: "UKMLA", includeGeneral: false }), emptyContext)).toEqual(["uk-1"]);
    expect(selectQuestions(exams, options({ exam: "any" }), emptyContext)).toHaveLength(4);
  });

  it("reads the form: the exam, the tick box, and old forms without either", () => {
    expect(normalizeOptions({ exam: "PLAB", includeGeneral: "on" }, [])).toMatchObject({ exam: "PLAB", includeGeneral: true });
    expect(normalizeOptions({ exam: "PLAB", includeGeneral: null }, [])).toMatchObject({ includeGeneral: false });
    expect(normalizeOptions({ exam: "bad exam" }, [])).toMatchObject({ exam: "UKMLA" });
    expect(normalizeOptions({}, [])).toMatchObject({ exam: "any" });
  });
});

describe("a custom number of questions (50.1)", () => {
  it("keeps the sizes offered and reads a typed number", () => {
    expect(parseSessionCount("20", undefined)).toEqual({ count: 20 });
    expect(parseSessionCount("custom", " 7 ")).toEqual({ count: 7 });
    expect(parseSessionCount("custom", String(MAX_SESSION))).toEqual({ count: MAX_SESSION });
  });

  it("gives a plain message for a missing, odd or out-of-range number", () => {
    expect(parseSessionCount("custom", "")).toEqual({ error: `Type how many questions you'd like, from 1 to ${MAX_SESSION}.` });
    expect(parseSessionCount("custom", "2.5")).toEqual({ error: `Type a whole number of questions, from 1 to ${MAX_SESSION}.` });
    expect(parseSessionCount("custom", "ten")).toEqual({ error: `Type a whole number of questions, from 1 to ${MAX_SESSION}.` });
    expect(parseSessionCount("custom", "0")).toEqual({ error: `Choose from 1 to ${MAX_SESSION} questions.` });
    expect(parseSessionCount("custom", String(MAX_SESSION + 1))).toEqual({ error: `Choose from 1 to ${MAX_SESSION} questions.` });
  });

  it("falls back for anything else, as before", () => {
    expect(parseSessionCount("lots", undefined)).toEqual({ count: 10 });
    expect(parseSessionCount("999", undefined)).toEqual({ count: MAX_SESSION });
  });
});

describe("fewer questions than asked for (51.1)", () => {
  const base = {
    topics: [] as string[],
    match: "any" as const,
    filter: "any" as const,
    minLevel: 1,
    maxLevel: 5,
    count: 20,
    order: "random" as const,
    exam: "any",
    includeGeneral: true,
  };

  it("lists the criteria in plain words", () => {
    expect(describeCriteria(base)).toEqual([]);
    expect(
      describeCriteria({
        ...base,
        topics: ["asthma", "copd", "pneumonia"],
        exam: "UKMLA",
        minLevel: 2,
        maxLevel: 4,
        filter: "unanswered",
      }),
    ).toEqual(["tagged asthma, copd or pneumonia", "UKMLA exam or general", "difficulty 2 to 4", "ones you haven't answered"]);
    expect(describeCriteria({ ...base, topics: ["asthma", "copd"], match: "all", exam: "UKMLA", includeGeneral: false, minLevel: 3, maxLevel: 3 })).toEqual([
      "tagged asthma and copd",
      "UKMLA exam only",
      "difficulty 3",
    ]);
  });

  it("says how many are available, with the criteria", () => {
    expect(shortfallMessage(7, ["tagged asthma"])).toBe("Only 7 questions meeting your criteria (tagged asthma) are available.");
    expect(shortfallMessage(1, ["tagged asthma"])).toBe("Only 1 question meeting your criteria (tagged asthma) is available.");
    expect(shortfallMessage(12, [])).toBe("Only 12 questions are available in the bank.");
  });
});
