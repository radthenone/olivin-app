import { describe, expect, test } from "bun:test";
import { messages, type Locale } from "@olivin/i18n";
import { NO_SIGNUP_CONSENTS } from "@olivin/schemas";
import { NextIntlClientProvider } from "next-intl";
import { useForm } from "react-hook-form";
import { renderToStaticMarkup } from "react-dom/server";

import { SignupConsents } from "./signup-consents";

import { Form } from "@/components/ui/form";

/** Formularz z samymi zgodami, bo komponent czyta pola z kontekstu. */
function ConsentsForm() {
  const form = useForm({ defaultValues: NO_SIGNUP_CONSENTS });

  return (
    <Form {...form}>
      <SignupConsents />
    </Form>
  );
}

function render(locale: Locale = "pl"): string {
  return renderToStaticMarkup(
    <NextIntlClientProvider
      locale={locale}
      messages={messages[locale]}
      timeZone="Europe/Warsaw"
    >
      <ConsentsForm />
    </NextIntlClientProvider>,
  );
}

/**
 * Zgody przy zakładaniu konta wg specu #487.
 *
 * Dopisek „(wymagane)” mają tylko regulamin i polityka prywatności, a nad
 * grupą stoi separator `border`.
 */
describe("SignupConsents", () => {
  test("marks only the terms and privacy consents as required", () => {
    const html = render();

    expect(html.match(/\(wymagane\)/g)).toHaveLength(2);
    expect(html).toMatch(
      /Akceptuję regulamin\.(?:<!-- -->|\s)*<span[^>]*>\(wymagane\)/,
    );
    expect(html).toMatch(
      /Akceptuję politykę prywatności\.(?:<!-- -->|\s)*<span[^>]*>\(wymagane\)/,
    );
    expect(html).toContain(
      "Chcę otrzymywać informacje marketingowe e-mailem (opcjonalnie).</label>",
    );
  });

  test("renders the required suffix in muted foreground", () => {
    expect(render()).toContain(
      '<span class="text-muted-foreground">(wymagane)</span>',
    );
  });

  test("puts a border separator above the consents fieldset", () => {
    const html = render();

    expect(html).toContain('class="border-t border-border pt-4"');
    expect(html).toContain("<legend");
    expect(html).toContain("Zgody");
  });

  test("renders the required suffix in English when locale is en", () => {
    expect(render("en").match(/\(required\)/g)).toHaveLength(2);
  });
});
