import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";

import {
  AuthFormCard,
  AuthFormError,
  AuthFormLink,
  AuthFormSeparator,
  AuthSubmitButton,
} from "./auth-form-shell";

/**
 * Wspólny szkielet ekranów auth (#406, #486).
 *
 * Nagłówek panelu (nadtytuł, h1, opis) bez karty, błąd formularza
 * z `role="alert"` i link w tekście mają jeden wygląd we wszystkich
 * formularzach auth. Testujemy markup, bo
 * komponenty są czyste i nie potrzebują przeglądarki.
 */
describe("AuthFormCard", () => {
  test("renders the eyebrow, the title as an h1 and the description", () => {
    const markup = renderToStaticMarkup(
      <AuthFormCard
        description="Podaj adres e-mail"
        eyebrow="Konto"
        title="Zaloguj kodem"
      >
        <p>treść</p>
      </AuthFormCard>,
    );

    expect(markup).toContain("Konto");
    expect(markup).toContain("<h1");
    expect(markup).toContain("Zaloguj kodem");
    expect(markup).toContain("Podaj adres e-mail");
    expect(markup).toContain("<p>treść</p>");
    expect(markup.indexOf("Konto")).toBeLessThan(markup.indexOf("<h1"));
  });

  test("styles the title as a display heading without a card wrapper", () => {
    const markup = renderToStaticMarkup(
      <AuthFormCard description="Opis" eyebrow="Konto" title="Zaloguj się">
        <p>treść</p>
      </AuthFormCard>,
    );

    expect(markup).toContain(
      'class="font-display text-3xl italic text-foreground sm:text-4xl"',
    );
    expect(markup).not.toContain('data-slot="card');
  });
});

describe("AuthFormError", () => {
  test("renders an alert with the message when one is set", () => {
    const markup = renderToStaticMarkup(
      <AuthFormError message="Kod nie pasuje" />,
    );

    expect(markup).toContain('role="alert"');
    expect(markup).toContain("Kod nie pasuje");
  });

  test("renders nothing when there is no message", () => {
    expect(renderToStaticMarkup(<AuthFormError message={undefined} />)).toBe(
      "",
    );
  });
});

describe("AuthSubmitButton", () => {
  test("shows the pending label and disables itself while submitting", () => {
    const markup = renderToStaticMarkup(
      <AuthSubmitButton
        isPending
        label="Wyślij kod"
        pendingLabel="Wysyłanie..."
      />,
    );

    expect(markup).toContain("Wysyłanie...");
    expect(markup).toContain('disabled=""');
    expect(markup).toContain('type="submit"');
    expect(markup).toContain("w-full");
  });

  test("shows the idle label when not pending", () => {
    const markup = renderToStaticMarkup(
      <AuthSubmitButton
        isPending={false}
        label="Wyślij kod"
        pendingLabel="Wysyłanie..."
      />,
    );

    expect(markup).toContain("Wyślij kod");
    expect(markup).not.toContain('disabled=""');
  });
});

describe("AuthFormLink", () => {
  test("renders an in-text link with the shared highlight classes", () => {
    const markup = renderToStaticMarkup(
      <AuthFormLink href="/pl/login">Wróć do hasła</AuthFormLink>,
    );

    expect(markup).toContain('href="/pl/login"');
    expect(markup).toContain(
      "text-center text-sm text-highlight underline underline-offset-3",
    );
    expect(markup).toContain("Wróć do hasła");
  });
});

describe("AuthFormSeparator", () => {
  test("renders the label between two decorative lines", () => {
    const markup = renderToStaticMarkup(<AuthFormSeparator label="lub" />);

    expect(markup).toContain("lub");
    expect(markup.match(/aria-hidden="true"/g)).toHaveLength(2);
  });
});
