import { beforeEach, describe, expect, mock, test } from "bun:test";

const actualAuth = await import("@olivin/features/auth");

let mockSession: { user: { display: string } | null; isChecking: boolean } = {
  user: null,
  isChecking: false,
};

mock.module("@olivin/features/auth", () => ({
  ...actualAuth,
  useSession: () => ({
    ...mockSession,
    isAuthenticated: mockSession.user !== null,
  }),
  useLogout: () => ({ logout: async () => {}, isPending: false }),
}));

const { AccountMenu } = await import("./account-menu");
const { renderShell } = await import("./test-utils");

/** Konto w panelu: link logowania albo przycisk karty zalogowanego klienta. */
describe("AccountMenu", () => {
  beforeEach(() => {
    mockSession = { user: null, isChecking: false };
  });

  test("links a signed-out customer to the login page", () => {
    const html = renderShell(<AccountMenu />);

    expect(html).toContain('href="/pl/login"');
    expect(html).toContain('aria-label="Zaloguj się"');
    expect(html).not.toContain("<button");
  });

  test("keeps the place empty while the session is being checked", () => {
    mockSession = { user: null, isChecking: true };

    const html = renderShell(<AccountMenu />);

    expect(html).not.toContain("<a ");
    expect(html).toContain('aria-hidden="true"');
  });

  test("shows a closed account button for a signed-in customer", () => {
    mockSession = { user: { display: "Anna" }, isChecking: false };

    const html = renderShell(<AccountMenu />, "en");

    expect(html).toContain('aria-label="Account"');
    expect(html).toContain('aria-expanded="false"');
    // Karta z „Signed in as …” i „Sign out” pojawia się dopiero po kliknięciu.
    expect(html).not.toContain("Signed in as");
    expect(html).not.toContain('href="/en/login"');
  });
});
