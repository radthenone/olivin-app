import { describe, expect, mock, test } from "bun:test";
import { renderToString } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { roles } from "@olivin/tokens";
import type { Category } from "@olivin/api/generated/apps/schemas";
import { AppIntlProvider } from "@core/i18n";

/** Zmienne przekazane do `vars`, czyli role ciemnej sekcji hero. */
let mockDarkVars: Record<string, string> = {};
mock.module("nativewind", () => ({
  useColorScheme: () => ({ colorScheme: "light" }),
  colorScheme: { set: () => {}, get: () => "light" },
  vars: (values: Record<string, string>) => {
    mockDarkVars = values;
    return {};
  },
}));
mock.module("@expo/vector-icons/Ionicons", () => ({ default: () => null }));
mock.module("expo-image", () => ({
  Image: ({ accessibilityLabel }: { accessibilityLabel?: string }) => (
    <img alt={accessibilityLabel ?? ""} />
  ),
}));
mock.module("expo-router", () => ({
  // Komplet nazw: mock jest wspólny dla plików testów, a import nazwy musi istnieć.
  Link: () => null,
  useLocalSearchParams: () => ({}),
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {} }),
}));

const { getActiveLocale } = await import("@core/i18n");
const { withAlpha } = await import("@core/theme/dark-scope");
const { StartScreen } = await import("./StartScreen");

const tree = [
  {
    id: "c1",
    slug: "pierscionki",
    name: "Pierścionki",
    children: [
      { id: "c2", slug: "zareczynowe", name: "Zaręczynowe", children: [] },
    ],
  },
] as unknown as Category[];

/** Renderuje start z drzewem kategorii, błędem API albo w trakcie ładowania. */
function render(categories?: Category[] | Error) {
  const client = new QueryClient({
    defaultOptions: { queries: { retryOnMount: false } },
  });
  const queryKey = ["catalog", "categories", { locale: getActiveLocale() }];
  if (categories instanceof Error) {
    client
      .getQueryCache()
      .build(client, { queryKey })
      .setState({ status: "error", error: categories });
  } else if (categories) {
    client.setQueryData(queryKey, categories);
  }
  return renderToString(
    <QueryClientProvider client={client}>
      <AppIntlProvider initialLocale="pl">
        <StartScreen />
      </AppIntlProvider>
    </QueryClientProvider>,
  );
}

describe("StartScreen", () => {
  test("shows the brand, the catalog button and both sheet buttons", () => {
    const html = render(tree);
    expect(html).toContain('alt="Kobieta w czarnej sukni');
    expect(html).toContain('alt="Olivin"');
    expect(html).toContain("Blask oliwinu.");
    expect(html).toContain("Zobacz katalog");
    expect(html).toContain('aria-label="Menu"');
    expect(html).toContain('aria-label="Konto"');
  });

  test("lists only top level categories", () => {
    const html = render(tree);
    expect(html).toContain("Pierścionki");
    expect(html).not.toContain("Zaręczynowe");
  });

  test("shows six placeholders while categories load", () => {
    expect(render().match(/category-chip-skeleton/g)).toHaveLength(6);
  });

  test("hides the categories section when the API fails or is empty", () => {
    for (const categories of [new Error("boom"), []]) {
      const html = render(categories);
      expect(html).not.toContain("Kategorie");
      expect(html).toContain("Zobacz katalog");
    }
  });
});

describe("dark scope", () => {
  test("passes every dark role as an rgb triple", () => {
    expect(Object.keys(mockDarkVars)).toHaveLength(
      Object.keys(roles.dark).length,
    );
    for (const value of Object.values(mockDarkVars)) {
      expect(value).toMatch(/^\d{1,3} \d{1,3} \d{1,3}$/);
    }
  });

  test("appends the alpha channel to a role color", () => {
    const color = roles.dark.background ?? "";
    expect(withAlpha(color, 0)).toBe(`${color}00`);
    expect(withAlpha(color, 1)).toBe(`${color}ff`);
  });
});
