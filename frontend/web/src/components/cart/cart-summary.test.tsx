import { describe, expect, test } from "bun:test";
import type { Locale } from "@olivin/i18n";
import { formatMoney } from "@olivin/money";

import { renderShell } from "../shell/test-utils";

import { CartSummary } from "./cart-summary";
import { makeCart, pln } from "./cart-test-fixtures";

function renderSummary(
  cart: ReturnType<typeof makeCart>,
  locale: Locale = "pl",
) {
  return renderShell(
    <CartSummary
      cart={cart}
      isPromotionPending={false}
      locale={locale}
      onApplyPromotion={async () => {}}
      promoFeedback={null}
    />,
    locale,
  );
}

describe("CartSummary", () => {
  test("renders subtotal, total and shipping note without discount rows", () => {
    const cart = makeCart({ total: pln(132000) });

    const html = renderSummary(cart);

    expect(html).toContain("Produkty");
    expect(html).toContain(formatMoney(cart.subtotal, "pl"));
    expect(html).toContain("Razem");
    expect(html).toContain(formatMoney(cart.total, "pl"));
    expect(html).toContain("obliczana w kasie");
    expect(html).not.toContain("Rabat");
    expect(html).not.toContain("Kupon");
  });

  test("shows discount with promotion code when discount is positive", () => {
    const cart = makeCart({
      discountAmount: pln(18000),
      promotionCode: "ZIMA",
      total: pln(132000),
    });

    const html = renderSummary(cart);

    expect(html).toContain("Rabat ZIMA");
    expect(html).toContain(`−${formatMoney(cart.discountAmount, "pl")}`);
  });

  test("shows coupon row only when coupon amount is positive", () => {
    const cart = makeCart({
      couponAmount: pln(5000),
      couponCode: "WITAJ",
    });

    const html = renderSummary(cart);

    expect(html).toContain("Kupon WITAJ");
    expect(html).toContain(`−${formatMoney(cart.couponAmount, "pl")}`);
  });

  test("keeps checkout disabled with coming-soon label and links back to products", () => {
    const html = renderSummary(makeCart());

    expect(html).toMatch(
      /<button[^>]*disabled=""[^>]*>Przejdź do kasy<\/button>/,
    );
    expect(html).toContain("Wkrótce");
    expect(html).toContain('href="/pl/products"');
    expect(html).toContain("Kontynuuj zakupy");
  });

  test("renders English labels for the English locale", () => {
    const html = renderSummary(makeCart(), "en");

    expect(html).toContain("Items");
    expect(html).toContain("Total");
    expect(html).toContain("Go to checkout");
    expect(html).toContain("Coming soon");
    expect(html).toContain('href="/en/products"');
  });
});
