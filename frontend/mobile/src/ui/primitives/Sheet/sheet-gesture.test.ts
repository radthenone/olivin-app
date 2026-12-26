import { describe, expect, test } from "bun:test";
import { shouldCloseSheet } from "./sheet-gesture";

describe("sheet drag gesture", () => {
  test("closes after a long drag down or a quick flick", () => {
    expect(shouldCloseSheet(120, 0)).toBe(true);
    expect(shouldCloseSheet(20, 1)).toBe(true);
  });

  test("returns to place after a short slow drag or a drag up", () => {
    expect(shouldCloseSheet(40, 0.1)).toBe(false);
    expect(shouldCloseSheet(-60, 1)).toBe(false);
  });
});
