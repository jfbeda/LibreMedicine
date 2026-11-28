import { describe, expect, it } from "vitest";
import { seededRandom } from "@/lib/practice/select";
import { checkImageFile, imageObjectPath, imagePath, imageProblems, isAllowedImageUrl, MAX_SOURCE_BYTES } from "./image";

const SB = "https://abc.supabase.co";
const UID = "11111111-1111-1111-1111-111111111111";

describe("checkImageFile", () => {
  it("accepts small JPEG, PNG and WebP files", () => {
    for (const type of ["image/jpeg", "image/png", "image/webp"])
      expect(checkImageFile({ size: 1000, type })).toBeNull();
  });

  it("refuses other types, empty files and files over 15 MB (larger photos are shrunk to 1 MB later)", () => {
    expect(checkImageFile({ size: 1000, type: "image/gif" })).toMatch(/JPEG, PNG or WebP/);
    expect(checkImageFile({ size: 1000, type: "image/svg+xml" })).toMatch(/JPEG, PNG or WebP/);
    expect(checkImageFile({ size: 0, type: "image/png" })).toMatch(/empty/);
    expect(checkImageFile({ size: MAX_SOURCE_BYTES + 1, type: "image/jpeg" })).toMatch(/limit is 15 MB/);
    expect(checkImageFile({ size: 5 * 1024 * 1024, type: "image/jpeg" })).toBeNull();
  });
});

describe("imageObjectPath", () => {
  it("gives the storage path of an image in the bucket, and null for anything else", () => {
    expect(imageObjectPath(`${SB}/storage/v1/object/public/question-images/${UID}/abcdefghijklmnop.jpg`)).toBe(
      `${UID}/abcdefghijklmnop.jpg`,
    );
    expect(imageObjectPath("https://evil.example/x.png")).toBeNull();
    expect(imageObjectPath(`${SB}/storage/v1/object/public/question-images/../x.png`)).toBeNull();
  });
});

describe("imagePath and isAllowedImageUrl", () => {
  it("puts uploads in the user's own folder, and accepts the resulting URL", () => {
    const p = imagePath(UID, "image/png", seededRandom(1));
    expect(p).toMatch(new RegExp(`^${UID}/[a-z0-9]{16}\\.png$`));
    expect(isAllowedImageUrl(`${SB}/storage/v1/object/public/question-images/${p}`, SB)).toBe(true);
  });

  it.each([
    "https://evil.example/tracker.png",
    `${SB}/storage/v1/object/public/other-bucket/${UID}/abcdefghijklmnop.png`,
    `${SB}/storage/v1/object/public/question-images/../secret.png`,
    `${SB}/storage/v1/object/public/question-images/${UID}/abcdefghijklmnop.svg`,
    `https://other.supabase.co/storage/v1/object/public/question-images/${UID}/abcdefghijklmnop.png`,
  ])("rejects %s", (url) => {
    expect(isAllowedImageUrl(url, SB)).toBe(false);
  });
});

describe("imageProblems", () => {
  const url = `${SB}/storage/v1/object/public/question-images/${UID}/abcdefghijklmnop.jpg`;
  it("is fine without an image", () => expect(imageProblems(null, SB)).toEqual([]));
  it("refuses images stored anywhere else", () =>
    expect(imageProblems({ url: "https://evil.example/x.png" }, SB).join()).toMatch(
      /Upload the image again/,
    ));
  it("accepts a stored image with a description", () =>
    expect(imageProblems({ url }, SB)).toEqual([]));
});
