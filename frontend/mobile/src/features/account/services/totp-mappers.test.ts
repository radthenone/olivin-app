import { describe, expect, test } from "bun:test";
import {
  mapAuthenticatorsResponseToTotpStatus,
  mapTotpSetupResponse,
} from "./totp-mappers";

describe("account TOTP response mappers", () => {
  test("maps empty authenticator list to inactive without 404", () => {
    const result = mapAuthenticatorsResponseToTotpStatus({
      status: 200,
      headers: new Headers(),
      data: { status: 200, data: [] },
    });

    expect(result).toEqual({ status: "inactive", authenticator: null });
  });

  test("maps authenticator list containing totp to active", () => {
    const totpItem = {
      type: "totp" as const,
      created_at: 1700000000,
      last_used_at: null,
    };

    const result = mapAuthenticatorsResponseToTotpStatus({
      status: 200,
      headers: new Headers(),
      data: { status: 200, data: [totpItem] },
    });

    expect(result).toEqual({ status: "active", authenticator: totpItem });
  });

  test("maps 401 authenticator list response to unavailable", () => {
    const result = mapAuthenticatorsResponseToTotpStatus({
      status: 401,
      headers: new Headers(),
      data: {
        status: 401,
        data: { flows: [] },
        meta: { is_authenticated: false },
      },
    });

    expect(result).toEqual({ status: "unavailable", authenticator: null });
  });

  test("maps 404 totp setup response with meta to setup", () => {
    const result = mapTotpSetupResponse({
      status: 404,
      headers: new Headers(),
      data: {
        status: 404,
        meta: {
          secret: "SECRET123",
          totp_url: "otpauth://totp/test?secret=SECRET123",
        },
      },
    });

    expect(result).toEqual({
      status: "setup",
      setup: {
        secret: "SECRET123",
        totp_url: "otpauth://totp/test?secret=SECRET123",
      },
    });
  });

  test("maps 409 totp setup conflict to unavailable", () => {
    const result = mapTotpSetupResponse({
      status: 409,
      headers: new Headers(),
      data: { status: 409 },
    });

    expect(result).toEqual({ status: "unavailable", setup: null });
  });
});
