import { describe, expect, test } from "bun:test";
import { formatMoney } from "@olivin/money";

import { renderShell } from "../shell/test-utils";

import {
  EMPTY_SIZE_VALUE,
  makeCartItem,
  makeRingVariant,
} from "./cart-test-fixtures";
import { CartLine } from "./cart-line";

function buttonTag(html: string, label: string): string {
  const match = html.match(
    new RegExp(`<button[^>]*aria-label="${label}"[^>]*>`),
  );
  if (!match) {
    throw new Error(`Brak przycisku „${label}”`);
  }
  return match[0];
}

function renderLine(
  item: ReturnType<typeof makeCartItem>,
  overrides: { isBusy?: boolean; error?: string | null } = {},
) {
  return renderShell(
    <CartLine
      error={overrides.error ?? null}
      isBusy={overrides.isBusy ?? false}
      item={item}
      locale="pl"
      onChangeQuantity={async () => {}}
      onRemove={async () => {}}
    />,
    "pl",
  );
}

describe("CartLine", () => {
  test("renders product link, metal and size, and line total", () => {
    const item = makeCartItem({ quantity: 2 });

    const html = renderLine(item);

    expect(html).toContain('href="/pl/products/pierscionek-lumen"');
    expect(html).toContain("Pierścionek Lumen");
    expect(html).toContain("Żółte złoto, 17");
    expect(html).toContain(formatMoney(item.lineTotal, "pl"));
    expect(html).toContain('src="https://cdn.example.com/lumen.webp"');
  });

  test("shows length in centimetres when the item has no ring size", () => {
    const item = makeCartItem({
      variant: makeRingVariant({
        metalColor: "white",
        size: EMPTY_SIZE_VALUE,
        length: "45",
      }),
    });

    const html = renderLine(item);

    expect(html).toContain("Białe złoto, 45 cm");
  });

  test("disables minus at quantity 1 and plus at quantity 5", () => {
    const minimal = renderLine(makeCartItem({ quantity: 1 }));
    const maximal = renderLine(makeCartItem({ quantity: 5 }));

    expect(buttonTag(minimal, "Zmniejsz ilość")).toContain('disabled=""');
    expect(buttonTag(minimal, "Zwiększ ilość")).not.toContain('disabled=""');
    expect(buttonTag(maximal, "Zmniejsz ilość")).not.toContain('disabled=""');
    expect(buttonTag(maximal, "Zwiększ ilość")).toContain('disabled=""');
  });

  test("disables all controls while a cart change is pending", () => {
    const html = renderLine(makeCartItem({ quantity: 2 }), { isBusy: true });

    expect(buttonTag(html, "Zmniejsz ilość")).toContain('disabled=""');
    expect(buttonTag(html, "Zwiększ ilość")).toContain('disabled=""');
    expect(buttonTag(html, "Usuń z koszyka")).toContain('disabled=""');
  });

  test("renders pair and engraving lines only when they apply", () => {
    const plain = renderLine(makeCartItem());
    const engraved = renderLine(
      makeCartItem({ isPair: true, engravingText: "Anna" }),
    );

    expect(plain).not.toContain("Para obrączek");
    expect(plain).not.toContain("Grawer:");
    expect(engraved).toContain("Para obrączek");
    expect(engraved).toContain("Grawer: Anna");
  });

  test("renders remove button with accessible label and line error", () => {
    const html = renderLine(makeCartItem(), {
      error: "Nie udało się zmienić ilości. Spróbuj ponownie.",
    });

    expect(buttonTag(html, "Usuń z koszyka")).toContain('type="button"');
    expect(html).toContain('role="alert"');
    expect(html).toContain("Nie udało się zmienić ilości. Spróbuj ponownie.");
  });
});
