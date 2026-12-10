import { describe, expect, test } from "bun:test";

import { shellMessages, webMessages } from "./web-messages";

/** Spłaszcza drzewo komunikatów do posortowanej listy kluczy z kropkami. */
function messageKeys(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return [prefix];
  }

  return Object.entries(value)
    .flatMap(([key, child]) =>
      messageKeys(child, prefix.length > 0 ? `${prefix}.${key}` : key),
    )
    .sort();
}

describe("webMessages", () => {
  test("shell.en.json covers every key from the shell.pl.json source", () => {
    // Rozjazd kluczy zostawiłby część panelu bez tekstu w jednym z języków.
    expect(messageKeys(shellMessages.en)).toEqual(
      messageKeys(shellMessages.pl),
    );
  });

  test("adds the shell namespace next to the shared catalogue", () => {
    const pl = webMessages("pl");

    expect(pl.shell.lightTheme).toBe("Włącz jasny motyw");
    expect(pl.auth.header.login).toBe("Zaloguj się");
    expect(webMessages("en").shell.lightTheme).toBe("Switch to light theme");
  });
});
