import { describe, expect, it } from "vitest";
import { INCOGNITO_SESSIONS_KEPT, parseIncognito, withIncognitoAnswer } from "./incognito";
import { parseSavedSession, resumeHref, serializeSavedSession, sessionFromUrl } from "./saved-session";
import { parseMode, sessionQuery } from "./session";

describe("incognito answers (39.4)", () => {
  it("keeps the latest answer to each question per session", () => {
    let all = withIncognitoAnswer({}, 100, "a", false);
    all = withIncognitoAnswer(all, 100, "a", true);
    all = withIncognitoAnswer(all, 100, "b", false);
    expect(all).toEqual({ "100": { a: true, b: false } });
  });

  it("keeps only the latest sessions", () => {
    let all = {};
    for (let t = 1; t <= INCOGNITO_SESSIONS_KEPT + 2; t++) all = withIncognitoAnswer(all, t, "a", true);
    expect(Object.keys(all).map(Number).sort((x, y) => x - y)).toEqual([3, 4, 5, 6, 7]);
  });

  it("reads stored text safely", () => {
    expect(parseIncognito(null)).toEqual({});
    expect(parseIncognito("not json")).toEqual({});
    expect(parseIncognito('{"100":{"a":true,"b":"yes"},"x":{"c":true}}')).toEqual({ "100": { a: true } });
  });
});

describe("session mode (39.4)", () => {
  it("adds &mode=incognito only for incognito sessions", () => {
    expect(sessionQuery(["a", "b"], 5)).toBe("session=a.b&t=5");
    expect(sessionQuery(["a", "b"], 5, "incognito")).toBe("session=a.b&t=5&mode=incognito");
    expect(parseMode("incognito")).toBe("incognito");
    expect(parseMode("exam")).toBe("normal");
    expect(parseMode(null)).toBe("normal");
  });

  it("resumes an incognito session as incognito", () => {
    const saved = sessionFromUrl("b", "a.b", "5", 1000, "incognito")!;
    expect(saved.mode).toBe("incognito");
    const back = parseSavedSession(serializeSavedSession(saved), 2000)!;
    expect(resumeHref(back)).toBe("/questions/b?session=a.b&t=5&mode=incognito");
  });

  it("leaves normal sessions as they were", () => {
    const saved = sessionFromUrl("b", "a.b", "5", 1000)!;
    expect(saved.mode).toBeUndefined();
    expect(resumeHref(saved)).toBe("/questions/b?session=a.b&t=5");
  });
});
