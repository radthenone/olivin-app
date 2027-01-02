import { describe, expect, mock, test } from "bun:test";
import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { Category, ProductList } from "@olivin/api/generated/apps/schemas";
import {
  currencyFromDeliveryCountry,
  toProductsListParams,
  type CatalogFilterState,
  type DeliveryCountry,
} from "@olivin/features/catalog";
import { AppIntlProvider } from "@core/i18n";

// NativeWind i @rn-primitives nie ładują się w bun test (jak w OrdersScreen.test.tsx).
mock.module("nativewind", () => ({
  useColorScheme: () => ({ colorScheme: "dark" }),
  colorScheme: { set: () => {}, get: () => "dark" },
}));
mock.module("@ui/primitives/Button", () => ({
  Button: ({ children }: { children: string }) => children,
}));
mock.module("@ui/primitives/Select", () => ({
  Select: ({ children }: { children: ReactNode }) => children,
  SelectTrigger: ({ children }: { children: ReactNode }) => children,
  SelectContent: () => null,
  SelectItem: () => null,
}));
mock.module("@ui/primitives/Sheet", () => ({
  Sheet: ({ open, children }: { open: boolean; children: ReactNode }) =>
    open ? children : null,
  SheetContent: ({ children }: { children: ReactNode }) => children,
}));
mock.module("@expo/vector-icons/Ionicons", () => ({ default: () => null }));
mock.module("expo-router", () => ({
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {} }),
}));
mock.module("@core/auth/auth.provider", () => ({
  useAuthContext: () => ({ isAuthenticated: true, isChecking: false }),
}));

/** Kraj dostawy ustawiany przez `renderScreen`. */
let mockCountry: DeliveryCountry = "PL";
mock.module("@features/delivery-country/use-delivery-country", () => ({
  useDeliveryCountry: () => ({
    country: mockCountry,
    currency: currencyFromDeliveryCountry(mockCountry),
    setCountry: () => {},
  }),
}));

const { getActiveLocale } = await import("@core/i18n");
const { ProductListScreen } = await import("./ProductListScreen");
const { FilterSheetForm } = await import("./FilterSheet");
const { CategoryMenu } = await import("./CategoryMenu");

const tree = [
  {
    id: "c1",
    slug: "pierscionki",
    name: "Pierścionki",
    children: [
      { id: "c2", slug: "zareczynowe", name: "Zaręczynowe", children: [] },
    ],
  },
  { id: "c3", slug: "kolczyki", name: "Kolczyki", children: [] },
] as unknown as Category[];

const earrings = {
  id: "p1",
  slug: "zlote-kolczyki",
  name: "Złote kolczyki",
  isAvailable: true,
  cheapestVariant: null,
} as unknown as ProductList;

interface Scenario {
  category?: string;
  filters?: CatalogFilterState;
  products?: ProductList[];
  categories?: Category[] | Error;
  country?: DeliveryCountry;
}

function render(node: ReactNode, client: QueryClient) {
  return renderToString(
    <QueryClientProvider client={client}>
      <AppIntlProvider initialLocale="pl">{node}</AppIntlProvider>
    </QueryClientProvider>,
  );
}

/** Renderuje ekran na prawdziwych hookach, z odpowiedziami API w cache. */
function renderScreen({
  category,
  filters = {},
  products,
  categories = tree,
  country = "PL",
}: Scenario) {
  mockCountry = country;
  const currency = currencyFromDeliveryCountry(country);
  const client = new QueryClient({
    defaultOptions: { queries: { retryOnMount: false } },
  });
  const locale = getActiveLocale();
  const categoriesKey = ["catalog", "categories", { locale }];
  if (categories instanceof Error) {
    client
      .getQueryCache()
      .build(client, { queryKey: categoriesKey })
      .setState({ status: "error", error: categories });
  } else {
    client.setQueryData(categoriesKey, categories);
  }
  if (products) {
    client.setQueryData(
      [
        "catalog",
        "products",
        { locale, ...toProductsListParams(filters, { category }), currency },
      ],
      {
        pages: [{ count: products.length, results: products }],
        pageParams: [1],
      },
    );
  }
  return render(
    <ProductListScreen category={category} initialFilters={filters} />,
    client,
  );
}

describe("ProductListScreen", () => {
  test("shows the whole catalog without a category", () => {
    const html = renderScreen({ products: [earrings] });
    expect(html).toContain("Wszystkie produkty");
    expect(html).toContain("Złote kolczyki");
    expect(html).toContain('aria-label="Menu"');
    expect(html).toContain('aria-label="Konto"');
    expect(html).not.toContain("Usuń filtr");
  });

  test("shows the category name from the tree", () => {
    const html = renderScreen({ category: "kolczyki", products: [earrings] });
    expect(html).toContain(">Kolczyki<");
    expect(html).not.toContain("Wszystkie produkty");
  });

  test("shows the not-found view for an unknown category", () => {
    const html = renderScreen({ category: "nieznana", products: [] });
    expect(html).toContain("Błąd 404");
    expect(html).toContain("Zobacz kolekcje");
  });

  test("shows the error view when the category tree fails", () => {
    const html = renderScreen({
      category: "kolczyki",
      products: [earrings],
      categories: new Error("boom"),
    });
    expect(html).toContain("Spróbuj ponownie");
    expect(html).not.toContain("Złote kolczyki");
  });

  test("keeps the controls visible while products load", () => {
    const html = renderScreen({ filters: { search: "opal" } });
    expect(html).toContain('value="opal"');
    expect(html).not.toContain("Brak produktów");
  });

  test("lists selected filters as removable chips with a counter", () => {
    const html = renderScreen({
      filters: { material: "gold", priceMin: 100, search: "opal" },
      products: [earrings],
    });
    expect(html).toContain("Filtry · 2");
    expect(html).toContain("Usuń filtr Złoto");
    expect(html).toContain("Usuń filtr Od ");
    expect(html).not.toContain("Usuń filtr opal");
  });

  test("labels the price filter in PLN when the catalog shows EUR", () => {
    const html = renderScreen({
      country: "DE",
      filters: { priceMax: 100 },
      products: [
        {
          ...earrings,
          cheapestVariant: { price: { amount: 5000, currency: "EUR" } },
        } as unknown as ProductList,
      ],
    });
    expect(html).toContain("€");
    expect(html).toMatch(/Usuń filtr Do 100,00\szł/);
  });

  test("offers clearing only when filters or a phrase narrow the result", () => {
    for (const filters of [{ search: "xyz" }, { material: "gold" as const }]) {
      const html = renderScreen({ filters, products: [] });
      expect(html).toContain("Brak produktów dla wybranych filtrów.");
      expect(html).toContain("Wyczyść filtry");
    }
    const html = renderScreen({ products: [] });
    expect(html).not.toContain("Wyczyść filtry");
  });
});

describe("FilterSheetForm", () => {
  const renderForm = (sizes: string[], lengths: string[]) =>
    render(
      <FilterSheetForm
        dimensions={{ sizes, lengths } as never}
        filters={{ material: "gold", priceMin: 100 }}
        onApply={() => {}}
      />,
      new QueryClient(),
    );

  test("shows sizes or lengths only when the category has them", () => {
    expect(renderForm([], [])).not.toContain("Rozmiar");
    const rings = renderForm(["12"], []);
    expect(rings).toContain("Rozmiar");
    expect(rings).not.toContain("Długość");
    expect(renderForm([], ["45"])).toContain("Długość");
  });

  test("starts from the applied filters with the price in PLN", () => {
    const html = renderForm([], []);
    expect(html).toContain('value="100"');
    expect(html).toContain("Cena (PLN)");
    expect(html).toContain("Pokaż wyniki");
  });
});

describe("CategoryMenu", () => {
  test("lists every category of the tree, parents before children", () => {
    const client = new QueryClient();
    client.setQueryData(
      ["catalog", "categories", { locale: getActiveLocale() }],
      tree,
    );
    const html = render(<CategoryMenu />, client);
    const positions = [
      "Pierścionki",
      "Zaręczynowe",
      "Kolczyki",
      "Kolekcje",
      "Nowości",
    ].map((name) => html.indexOf(name));
    expect(positions[0]).toBeGreaterThan(-1);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });
});
