import { readFile } from "node:fs/promises";
import { describe, expect, test } from "bun:test";

/** Czyta kod źródłowy wariantu platformy leżącego obok tego testu. */
function readVariantSource(fileName: string): Promise<string> {
  return readFile(new URL(fileName, import.meta.url), "utf8");
}

describe("delivery country storage platform variants", () => {
  /** Web nie ma SecureStore, więc wariant web nie może go importować. */
  test("web variant does not import expo-secure-store", async () => {
    const source = await readVariantSource("./delivery-country.storage.web.ts");

    expect(source).not.toContain("expo-secure-store");
  });

  /** Fallback działa też w testach, więc SecureStore nie może być w nim importowany. */
  test("fallback variant does not import expo-secure-store", async () => {
    const source = await readVariantSource("./delivery-country.storage.ts");

    expect(source).not.toContain("expo-secure-store");
  });

  /** Native zapisuje kraj w SecureStore. */
  test("native variant stores the country in expo-secure-store", async () => {
    const source = await readVariantSource(
      "./delivery-country.storage.native.ts",
    );

    expect(source).toContain("expo-secure-store");
  });
});
