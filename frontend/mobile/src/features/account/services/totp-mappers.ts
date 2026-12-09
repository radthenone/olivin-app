import type {
  getAllauthClientV1AccountAuthenticatorsResponse,
  getAllauthClientV1AccountAuthenticatorsTotpResponse,
} from "@olivin/api/generated/auth/account-2fa/account-2fa";
import type { TOTPAuthenticator } from "@olivin/api/generated/auth/schemas/tOTPAuthenticator";
import type { TOTPAuthenticatorNotFoundResponseMeta } from "@olivin/api/generated/auth/schemas/tOTPAuthenticatorNotFoundResponseMeta";

export type TotpStatusResult =
  | {
      status: "active";
      authenticator: TOTPAuthenticator;
    }
  | {
      status: "inactive";
      authenticator: null;
    }
  | {
      status: "unavailable";
      authenticator: null;
    };

export type TotpSetupResult =
  | {
      status: "setup";
      setup: TOTPAuthenticatorNotFoundResponseMeta;
    }
  | {
      status: "active";
      setup: null;
    }
  | {
      status: "unavailable";
      setup: null;
    };

/**
 * Wyciąga status TOTP z listy aktywnych authenticatorów allauth (HTTP 200).
 */
export function mapAuthenticatorsResponseToTotpStatus(
  response: getAllauthClientV1AccountAuthenticatorsResponse,
): TotpStatusResult {
  if (response.status !== 200) {
    return { status: "unavailable", authenticator: null };
  }

  const totp = response.data.data.find(
    (item): item is TOTPAuthenticator => item.type === "totp",
  );

  if (totp) {
    return { status: "active", authenticator: totp };
  }

  return { status: "inactive", authenticator: null };
}

/**
 * Mapuje odpowiedź setupu TOTP (404 z `meta` oznacza gotowość do konfiguracji).
 */
export function mapTotpSetupResponse(
  response: getAllauthClientV1AccountAuthenticatorsTotpResponse,
): TotpSetupResult {
  if (response.status === 404) {
    return { status: "setup", setup: response.data.meta };
  }

  if (response.status === 200) {
    return { status: "active", setup: null };
  }

  return { status: "unavailable", setup: null };
}
