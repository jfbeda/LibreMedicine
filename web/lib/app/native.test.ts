import { describe, expect, it } from "vitest";
import { appPlatform, appUserAgent } from "./native";

const ANDROID_WEBVIEW =
  "Mozilla/5.0 (Linux; Android 15; Pixel 8 Build/AP3A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36";
const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148";

describe("appPlatform", () => {
  it("finds the app's marker at the end of the user agent", () => {
    expect(appPlatform(`${ANDROID_WEBVIEW} ${appUserAgent("android")}`)).toBe("android");
    expect(appPlatform(`${IPHONE} ${appUserAgent("ios")}`)).toBe("ios");
  });

  it("is null in ordinary browsers, on the server and for look-alikes", () => {
    expect(appPlatform(ANDROID_WEBVIEW)).toBeNull();
    expect(appPlatform(IPHONE)).toBeNull();
    expect(appPlatform(undefined)).toBeNull();
    expect(appPlatform(null)).toBeNull();
    expect(appPlatform("")).toBeNull();
    expect(appPlatform(`${IPHONE} NotLibreMedicineApp/ios`)).toBeNull();
    expect(appPlatform(`${IPHONE} LibreMedicineApp/windows`)).toBeNull();
    expect(appPlatform(`${IPHONE} LibreMedicineApp/iosx`)).toBeNull();
  });
});
