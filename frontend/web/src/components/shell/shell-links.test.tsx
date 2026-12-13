import { describe, expect, mock, test } from "bun:test";

const actualNavigation = await import("next/navigation");

mock.module("next/navigation", () => ({
  ...actualNavigation,
  usePathname: () => "/pl/collections",
}));

const { ShellLinks } = await import("./shell-links");
const { renderShell } = await import("./test-utils");

/** Panel linków: na stronie kolekcji aktywny jest link „Kolekcje”. */
describe("ShellLinks", () => {
  test("marks the collections link as current on the collections page", () => {
    const html = renderShell(<ShellLinks />);

    expect(html).toMatch(
      /<a aria-current="page"[^>]*href="\/pl\/collections"/,
    );
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
  });
});
