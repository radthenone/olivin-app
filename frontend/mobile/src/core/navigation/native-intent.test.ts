import { describe, expect, test } from "bun:test";
import { redirectSystemPath } from "@app/+native-intent";

describe("mobile native intent redirectSystemPath", () => {
  test("returns null for active OAuth callbacks so login screen stays mounted", () => {
    expect(
      redirectSystemPath({
        path: "com.olivin.frontend:/oauthredirect?code=abc&state=xyz",
        initial: false,
      }),
    ).toBeNull();

    expect(
      redirectSystemPath({
        path: "fb2738198596547336://authorize#access_token=tok",
        initial: false,
      }),
    ).toBeNull();

    expect(
      redirectSystemPath({
        path: "olivin://authredirect",
        initial: false,
      }),
    ).toBeNull();
  });

  test("redirects OAuth callbacks to /authredirect on cold start", () => {
    expect(
      redirectSystemPath({
        path: "com.olivin.frontend:/oauthredirect?code=abc&state=xyz",
        initial: true,
      }),
    ).toBe("/authredirect");

    expect(
      redirectSystemPath({
        path: "fb2738198596547336://authorize#access_token=tok",
        initial: true,
      }),
    ).toBe("/authredirect");
  });

  test("preserves regular deep links and non-callback paths", () => {
    expect(
      redirectSystemPath({
        path: "olivin://product/gold-ring",
        initial: false,
      }),
    ).toBe("olivin://product/gold-ring");

    expect(
      redirectSystemPath({
        path: "olivin://product/authorize-ring",
        initial: false,
      }),
    ).toBe("olivin://product/authorize-ring");
  });
});
