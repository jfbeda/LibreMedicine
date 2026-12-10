import { describe, expect, it } from "vitest";
import { buildMyDataFile, myDataFilename } from "./my-data";

const now = new Date("2026-12-10T23:30:00Z");
const url = (path: string) => `https://example.supabase.co/storage/v1/object/public/question-images/${path}`;

describe("myDataFilename", () => {
  it("is dated in UTC", () => {
    expect(myDataFilename(now)).toBe("libremedicine-my-data-2026-12-10.json");
  });
});

describe("buildMyDataFile", () => {
  it("adds a note, the time, and the data", () => {
    const file = buildMyDataFile({ account: { username: "Ana" }, answers: [] }, now, "https://site.test", url);
    expect(file.exported_at).toBe("2026-12-10T23:30:00.000Z");
    expect(file.about).toContain("https://site.test/privacy");
    expect(file.account).toEqual({ username: "Ana" });
    expect(file.answers).toEqual([]);
  });

  it("gives each uploaded image its public address", () => {
    const file = buildMyDataFile(
      { uploaded_images: [{ path: "abc/x.png", uploaded_at: "t" }, "odd"] },
      now,
      "https://site.test",
      url,
    );
    expect(file.uploaded_images).toEqual([
      { path: "abc/x.png", uploaded_at: "t", url: url("abc/x.png") },
      "odd",
    ]);
  });

  it("copes with something that isn't an object", () => {
    const file = buildMyDataFile(null, now, "https://site.test", url);
    expect(Object.keys(file)).toEqual(["about", "exported_at"]);
  });
});
