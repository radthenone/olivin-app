import { describe, expect, test } from "bun:test";
import type { Locale } from "@olivin/i18n";

import { renderShell } from "../shell/test-utils";

import { PromoCodeForm, type PromoFeedback } from "./promo-code-form";

function renderForm(feedback: PromoFeedback | null, locale: Locale = "pl") {
  return renderShell(
    <PromoCodeForm
      feedback={feedback}
      isPending={false}
      onApply={async () => {}}
    />,
    locale,
  );
}

describe("PromoCodeForm", () => {
  test("renders label, placeholder and a disabled apply button for an empty field", () => {
    const html = renderForm(null);

    expect(html).toContain("Kod promocyjny");
    expect(html).toContain('placeholder="np. ZIMA"');
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>Zastosuj<\/button>/);
    expect(html).not.toContain('role="alert"');
    expect(html).not.toContain('role="status"');
  });

  test("announces applied code as status", () => {
    const html = renderForm({ kind: "applied", code: "ZIMA" });

    expect(html).toContain('role="status"');
    expect(html).toContain("Kod ZIMA dodany");
    expect(html).toContain("text-highlight");
  });

  test("links invalid-code message to the input and marks the input invalid", () => {
    const html = renderForm({ kind: "invalid" });

    expect(html).toContain('role="alert"');
    expect(html).toContain("Ten kod promocyjny nie jest aktywny.");
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain("aria-describedby=");
  });

  test("shows generic error for failed requests", () => {
    const html = renderForm({ kind: "error" });

    expect(html).toContain("Nie udało się zastosować kodu. Spróbuj ponownie.");
    expect(html).toContain('aria-invalid="true"');
  });

  test("renders English feedback for the English locale", () => {
    const html = renderForm({ kind: "applied", code: "WINTER" }, "en");

    expect(html).toContain("Code WINTER applied");
    expect(html).toContain("Promo code");
    expect(html).toContain('placeholder="e.g. WINTER"');
  });
});
