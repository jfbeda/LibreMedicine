import { describe, expect, it } from "vitest";
import {
  parseSavedSession,
  resumeHref,
  SAVED_SESSION_TTL_MS,
  savedPosition,
  serializeSavedSession,
  sessionFromUrl,
  type SavedSession,
} from "./saved-session";

const NOW = 1_765_000_000_000;
const session: SavedSession = { ids: ["a-1", "b-2", "c-3"], startedAt: NOW - 5000, current: "b-2", savedAt: NOW };

describe("sessionFromUrl", () => {
  it("saves the question you're on in the URL's session", () => {
    expect(sessionFromUrl("b-2", "a-1.b-2.c-3", String(NOW - 5000), NOW)).toEqual(session);
  });

  it("isn't a session when the question isn't in it, or there's none", () => {
    expect(sessionFromUrl("z-9", "a-1.b-2", "1", NOW)).toBeNull();
    expect(sessionFromUrl("a-1", null, null, NOW)).toBeNull();
  });
});

describe("parseSavedSession", () => {
  it("reads back what was saved", () => {
    expect(parseSavedSession(serializeSavedSession(session), NOW + 1000)).toEqual(session);
  });

  it("forgets a session after 24 hours without moving", () => {
    const raw = serializeSavedSession(session);
    expect(parseSavedSession(raw, NOW + SAVED_SESSION_TTL_MS)).not.toBeNull();
    expect(parseSavedSession(raw, NOW + SAVED_SESSION_TTL_MS + 1)).toBeNull();
  });

  it.each([
    null,
    "",
    "not json",
    "null",
    "[]",
    JSON.stringify({ ids: "a-1.b-2", current: "z-9", startedAt: 1, savedAt: NOW }),
    JSON.stringify({ ids: "a-1", current: "a-1", startedAt: "1", savedAt: NOW }),
    JSON.stringify({ ids: "a-1", current: "a-1", startedAt: 1, savedAt: NOW + 3_600_000 }),
    JSON.stringify({ ids: "BAD ID", current: "BAD ID", startedAt: 1, savedAt: NOW }),
  ])("rejects %j", (raw) => {
    expect(parseSavedSession(raw, NOW)).toBeNull();
  });
});

describe("resume", () => {
  it("goes back to the same question in the same session", () => {
    expect(resumeHref(session)).toBe(`/questions/b-2?session=a-1.b-2.c-3&t=${NOW - 5000}`);
    expect(savedPosition(session)).toEqual({ number: 2, total: 3 });
  });
});
