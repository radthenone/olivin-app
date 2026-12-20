import { afterEach, describe, expect, test } from "bun:test";

import {
  PREFERENCES_SCRIPT,
  applyCookiePreferences,
  applyPanelState,
  applyTheme,
  preferenceCookie,
  switchLocalePath,
} from "./preferences";

/** Atrapa `<html>` z tym, czego dotykają skrypt i przełączniki. */
function fakeDocument(cookie: string) {
  const classes = new Set(["dark"]);
  const attributes: Record<string, string> = {};
  const dataset: Record<string, string> = {};

  return {
    cookie,
    classes,
    attributes,
    documentElement: {
      dataset,
      classList: {
        remove: (name: string) => classes.delete(name),
        toggle: (name: string, force: boolean) =>
          force ? classes.add(name) : classes.delete(name),
      },
      setAttribute: (name: string, value: string) => {
        attributes[name] = value;
      },
    },
  };
}

/** Uruchamia skrypt z `<head>` na atrapie dokumentu. */
function runScript(cookie: string) {
  const doc = fakeDocument(cookie);
  new Function("document", PREFERENCES_SCRIPT)(doc);
  return doc;
}

const globals = globalThis as Record<string, unknown>;
const originalDocument = globals.document;
const originalLocation = globals.location;

afterEach(() => {
  globals.document = originalDocument;
  globals.location = originalLocation;
});

describe("PREFERENCES_SCRIPT", () => {
  test("keeps the dark theme and breakpoint panel state without cookies", () => {
    const doc = runScript("");

    expect(doc.classes.has("dark")).toBe(true);
    expect(doc.attributes["data-panel"]).toBeUndefined();
  });

  test("removes the dark class when the theme cookie is light", () => {
    const doc = runScript("NEXT_LOCALE=pl; theme=light");

    expect(doc.classes.has("dark")).toBe(false);
  });

  test("applies the panel state from the cookie", () => {
    expect(runScript("panel=collapsed").attributes["data-panel"]).toBe(
      "collapsed",
    );
    expect(runScript("a=1; panel=expanded; b=2").attributes["data-panel"]).toBe(
      "expanded",
    );
  });

  test("ignores unknown cookie values", () => {
    const doc = runScript("theme=sepia; panel=wide; mytheme=light");

    expect(doc.classes.has("dark")).toBe(true);
    expect(doc.attributes["data-panel"]).toBeUndefined();
  });
});

describe("applyCookiePreferences", () => {
  test("reapplies the cookies to the html element after a remount", () => {
    const doc = fakeDocument("theme=light; panel=collapsed");
    globals.document = doc;

    applyCookiePreferences("theme", "panel");

    expect(doc.classes.has("dark")).toBe(false);
    expect(doc.attributes["data-panel"]).toBe("collapsed");
  });
});

describe("applyTheme", () => {
  test("switches the html class and remembers the theme in a cookie", () => {
    const doc = fakeDocument("");
    globals.document = doc;
    globals.location = { protocol: "http:" };

    applyTheme("light");
    expect(doc.classes.has("dark")).toBe(false);
    expect(doc.cookie).toBe(preferenceCookie("theme", "light", false));

    applyTheme("dark");
    expect(doc.classes.has("dark")).toBe(true);
    expect(doc.cookie).toStartWith("theme=dark; path=/;");
  });
});

describe("applyPanelState", () => {
  test("overrides the panel state and remembers it in a cookie", () => {
    const doc = fakeDocument("");
    globals.document = doc;
    globals.location = { protocol: "https:" };

    applyPanelState("collapsed");

    expect(doc.documentElement.dataset.panel).toBe("collapsed");
    expect(doc.cookie).toBe(preferenceCookie("panel", "collapsed", true));
    expect(doc.cookie).toEndWith("; Secure");
  });
});

describe("switchLocalePath", () => {
  test("keeps the route and swaps only the language prefix", () => {
    expect(switchLocalePath("/pl/products/gold-ring", "en")).toBe(
      "/en/products/gold-ring",
    );
    expect(switchLocalePath("/en/categories/rings", "pl")).toBe(
      "/pl/categories/rings",
    );
  });

  test("handles the home page and paths without a prefix", () => {
    expect(switchLocalePath("/pl", "en")).toBe("/en");
    expect(switchLocalePath("/", "en")).toBe("/en");
    expect(switchLocalePath("/products", "pl")).toBe("/pl/products");
  });

  test("carries the query string over to the other language", () => {
    expect(switchLocalePath("/pl/login", "en", "x=1")).toBe("/en/login?x=1");
    expect(switchLocalePath("/en/products", "pl", "page=2&sort=price")).toBe(
      "/pl/products?page=2&sort=price",
    );
    expect(switchLocalePath("/pl/login", "en", "")).toBe("/en/login");
  });
});
