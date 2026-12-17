import { describe, expect, test } from "bun:test";
import { renderToString } from "react-dom/server";
import type { Cart, CartItem } from "@olivin/api/generated/apps/schemas";
import { formatMoney } from "@olivin/money";
import { roles } from "@olivin/tokens";
import { AppIntlProvider } from "@core/i18n";

import { CartContent, type CartContentProps } from "./CartContent";

/** Wartości pustego rozmiaru i długości: API zwraca je dla wyrobu bez nich. */
const EMPTY_SIZE = "" as unknown as CartItem["variant"]["size"];
const EMPTY_LENGTH = "" as unknown as CartItem["variant"]["length"];

const noop = async () => {};

const pln = (amount: number) => ({ amount, currency: "PLN" });

function makeItem(): CartItem {
  return {
    id: "item-ring",
    variant: {
      id: "variant-ring",
      sku: "RING-17-YG",
      productName: "Pierścionek Lumen",
      productSlug: "pierscionek-lumen",
      metalColor: "yellow",
      size: "17",
      length: EMPTY_LENGTH,
      isMadeToOrder: false,
      thumbnailUrl: null,
    },
    quantity: 1,
    engravingText: "Anna",
    secondSize: EMPTY_SIZE,
    secondEngravingText: "",
    isPair: false,
    unitPrice: pln(150000),
    goodsPrice: pln(150000),
    engravingPrice: pln(0),
    lineTotal: pln(150000),
  };
}

function makeCart(overrides: Partial<Cart> = {}): Cart {
  const items = overrides.items ?? [makeItem()];
  return {
    cartToken: null,
    items,
    itemCount: items.length,
    subtotal: pln(150000),
    discountAmount: pln(0),
    couponAmount: pln(0),
    total: pln(150000),
    promotionCode: null,
    couponCode: null,
    ...overrides,
  };
}

function renderContent(
  overrides: Partial<CartContentProps> = {},
  locale: "pl" | "en" = "pl",
) {
  return renderToString(
    <AppIntlProvider initialLocale={locale}>
      <CartContent
        cart={null}
        isBusy={false}
        isError={false}
        isLoading={false}
        isPromotionPending={false}
        lineError={null}
        onApplyPromotion={noop}
        onChangeQuantity={noop}
        onContinueShopping={() => {}}
        onOpenProduct={() => {}}
        onRemove={noop}
        onRetry={() => {}}
        promoFeedback={null}
        roles={roles.light}
        {...overrides}
      />
    </AppIntlProvider>,
  );
}

/** Znacznik kontrolki (przycisku) o podanej etykiecie dostępności. */
function controlTag(html: string, label: string): string {
  const match = html.match(
    new RegExp(`<(?:div|button)[^>]*aria-label="${label}"[^>]*>`),
  );
  if (!match) {
    throw new Error(`Brak kontrolki „${label}”`);
  }
  return match[0];
}

describe("CartContent (mobile)", () => {
  test("renders busy skeleton while the cart loads", () => {
    const html = renderContent({ isLoading: true });

    expect(html).toContain('aria-busy="true"');
    expect(html).not.toContain("Razem");
  });

  test("renders load error with retry action", () => {
    const html = renderContent({ isError: true });

    expect(html).toContain("Nie udało się wczytać koszyka.");
    expect(html).toContain("Spróbuj ponownie");
  });

  test("renders empty cart with continue shopping link", () => {
    const html = renderContent({ cart: makeCart({ items: [] }) });

    expect(html).toContain("Twój koszyk jest pusty");
    expect(html).toContain("Kontynuuj zakupy");
    expect(html).not.toContain("Razem");
  });

  test("renders line details, quantity limits and summary with discount", () => {
    const cart = makeCart({
      discountAmount: pln(18000),
      promotionCode: "ZIMA",
      total: pln(132000),
    });

    const html = renderContent({ cart });

    expect(html).toContain("Pierścionek Lumen");
    expect(html).toContain("Żółte złoto, 17");
    expect(html).toContain("Grawer: Anna");
    expect(html).toContain("Rabat ZIMA");
    expect(html).toContain(`−${formatMoney(cart.discountAmount, "pl")}`);
    expect(html).toContain(formatMoney(cart.total, "pl"));
    expect(html).toContain("Przejdź do kasy");
    expect(html).toContain("Wkrótce");
    expect(controlTag(html, "Zmniejsz ilość")).toContain(
      'aria-disabled="true"',
    );
    expect(controlTag(html, "Zwiększ ilość")).not.toContain(
      'aria-disabled="true"',
    );
  });

  test("shows promo code rejection under the code field", () => {
    const html = renderContent({
      cart: makeCart(),
      promoFeedback: { kind: "invalid" },
    });

    expect(html).toContain("Ten kod promocyjny nie jest aktywny.");
  });

  test("renders English labels for the English locale", () => {
    const html = renderContent({ cart: makeCart() }, "en");

    expect(html).toContain("Go to checkout");
    expect(html).toContain("Coming soon");
    expect(html).toContain("Continue shopping");
  });
});
