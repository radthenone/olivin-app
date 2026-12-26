import { describe, expect, test } from "bun:test";
import type { Href } from "expo-router";
import {
  closeSheet,
  getPublicGroupOptions,
  openFromSheet,
} from "./sheet-options";

/** Router zapisujący kolejność wywołań. */
function recordingRouter(hasHistory: boolean) {
  const calls: string[] = [];
  const router = {
    back: () => void calls.push("back"),
    canGoBack: () => hasHistory,
    push: (href: Href) => void calls.push(`push ${String(href)}`),
    replace: (href: Href) => void calls.push(`replace ${String(href)}`),
  };
  return { calls, router };
}

describe("getPublicGroupOptions", () => {
  test("presents the group as a sheet when it opens on a sheet route", () => {
    for (const screen of ["menu", "account"]) {
      expect(getPublicGroupOptions({ screen })).toMatchObject({
        presentation: "formSheet",
      });
    }
  });

  test("keeps a regular card for the catalog", () => {
    expect(getPublicGroupOptions({ screen: "products/index" })).toEqual({});
    expect(getPublicGroupOptions(undefined)).toEqual({});
  });
});

describe("sheet navigation", () => {
  /** Ekran docelowy trafia do stosu pod arkuszem, więc arkusz znika pierwszy. */
  test("closes the sheet before opening the target", () => {
    const { calls, router } = recordingRouter(true);
    openFromSheet(router, "/login");
    expect(calls).toEqual(["back", "push /login"]);
  });

  test("falls back to the start screen without history", () => {
    const { calls, router } = recordingRouter(false);
    closeSheet(router);
    expect(calls).toEqual(["replace /"]);
  });
});
