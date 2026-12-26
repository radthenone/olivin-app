import { describe, expect, test } from "bun:test";
import { matchDeviceLocale } from "./device-locale";

describe("matchDeviceLocale", () => {
  test("maps a regional tag to a supported language", () => {
    expect(matchDeviceLocale("en-GB")).toBe("en");
    expect(matchDeviceLocale("pl-PL")).toBe("pl");
  });

  test("falls back to the default language", () => {
    expect(matchDeviceLocale("de-DE")).toBe("pl");
    expect(matchDeviceLocale(undefined)).toBe("pl");
  });
});
