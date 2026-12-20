import { describe, expect, test } from "bun:test";

import { renderShell } from "../shell/test-utils";

import { CartContent, type CartContentProps } from "./cart-content";
import { makeCart, makeCartItem } from "./cart-test-fixtures";

const noop = async () => {};

function renderContent(overrides: Partial<CartContentProps> = {}) {
  return renderShell(
    <CartContent
      cart={null}
      isBusy={false}
      isError={false}
      isLoading={false}
      isPromotionPending={false}
      lineError={null}
      locale="pl"
      onApplyPromotion={noop}
      onChangeQuantity={noop}
      onRemove={noop}
      onRetry={() => {}}
      promoFeedback={null}
      {...overrides}
    />,
    "pl",
  );
}

describe("CartContent", () => {
  test("renders skeleton while the cart loads", () => {
    const html = renderContent({ isLoading: true });

    expect(html).toContain('aria-busy="true"');
    expect(html).not.toContain("Razem");
  });

  test("renders load error with retry button", () => {
    const html = renderContent({ isError: true });

    expect(html).toContain('role="alert"');
    expect(html).toContain("Nie udało się wczytać koszyka.");
    expect(html).toContain("Spróbuj ponownie");
  });

  test("renders empty state with link to products when there are no items", () => {
    const html = renderContent({ cart: makeCart({ items: [] }) });

    expect(html).toContain("Twój koszyk jest pusty");
    expect(html).toContain('href="/pl/products"');
    expect(html).not.toContain("Razem");
  });

  test("renders empty state when the cart has not been fetched", () => {
    const html = renderContent({ cart: null });

    expect(html).toContain("Twój koszyk jest pusty");
  });

  test("renders items and summary when the cart has items", () => {
    const cart = makeCart({
      items: [
        makeCartItem({ id: "item-a" }),
        makeCartItem({
          id: "item-b",
          variant: {
            ...makeCartItem().variant,
            id: "variant-b",
            productName: "Kolczyki Aura",
            productSlug: "kolczyki-aura",
          },
        }),
      ],
    });

    const html = renderContent({ cart });

    expect(html).toContain("Pierścionek Lumen");
    expect(html).toContain("Kolczyki Aura");
    expect(html).toContain("Razem");
    expect(html).not.toContain("Twój koszyk jest pusty");
  });

  test("shows line error only on the affected item", () => {
    const cart = makeCart({
      items: [
        makeCartItem({ id: "item-a" }),
        makeCartItem({
          id: "item-b",
          variant: {
            ...makeCartItem().variant,
            productName: "Kolczyki Aura",
            productSlug: "kolczyki-aura",
          },
        }),
      ],
    });

    const html = renderContent({
      cart,
      lineError: {
        itemId: "item-b",
        message: "Nie udało się usunąć pozycji. Spróbuj ponownie.",
      },
    });

    expect(html.match(/role="alert"/g)?.length).toBe(1);
    expect(html).toContain("Nie udało się usunąć pozycji. Spróbuj ponownie.");
  });
});
