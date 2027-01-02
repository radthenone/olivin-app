import { describe, expect, test } from "bun:test";
import { getScrollEdges } from "./scroll-edges";

describe("getScrollEdges", () => {
  test("shows no arrows when everything fits or nothing is measured", () => {
    const none = { back: false, forward: false };
    expect(getScrollEdges({ offset: 0, viewport: 300, content: 300 })).toEqual(
      none,
    );
    expect(getScrollEdges({ offset: 0, viewport: 0, content: 600 })).toEqual(
      none,
    );
  });

  test("shows only the arrows that still lead somewhere", () => {
    const row = { viewport: 300, content: 600 };
    expect(getScrollEdges({ ...row, offset: 0 })).toEqual({
      back: false,
      forward: true,
    });
    expect(getScrollEdges({ ...row, offset: 150 })).toEqual({
      back: true,
      forward: true,
    });
    expect(getScrollEdges({ ...row, offset: 300 })).toEqual({
      back: true,
      forward: false,
    });
  });
});
