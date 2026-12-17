import { describe, expect, test } from "bun:test";
import {
  resolveAuthRouteAccess,
  type AuthRouteState,
} from "./auth-route-access";

const anonymous: AuthRouteState = {
  isAuthenticated: false,
  isUnauthenticated: true,
  isMfaRequired: false,
  isEmailVerificationRequired: false,
  isProviderSignupRequired: false,
};

const signedIn: AuthRouteState = {
  ...anonymous,
  isAuthenticated: true,
  isUnauthenticated: false,
};

const emailPending: AuthRouteState = {
  ...anonymous,
  isUnauthenticated: false,
  isEmailVerificationRequired: true,
};

const mfaPending: AuthRouteState = {
  ...anonymous,
  isUnauthenticated: false,
  isMfaRequired: true,
};

describe("resolveAuthRouteAccess", () => {
  test("anonymous user sees primary auth and verify-email, held or not", () => {
    const expected = {
      canAccessAuthRoutes: true,
      canUsePrimaryAuth: true,
      canVerifyEmail: true,
    };

    expect(resolveAuthRouteAccess(anonymous, false)).toEqual(expected);
    expect(resolveAuthRouteAccess(anonymous, true)).toEqual(expected);
  });

  test("signed-in user without hold gets no auth group and no verify-email", () => {
    const access = resolveAuthRouteAccess(signedIn, false);

    expect(access.canAccessAuthRoutes).toBe(false);
    expect(access.canVerifyEmail).toBe(false);
  });

  test("signed-in user with hold sees only verify-email, not login or registration", () => {
    expect(resolveAuthRouteAccess(signedIn, true)).toEqual({
      canAccessAuthRoutes: true,
      canUsePrimaryAuth: false,
      canVerifyEmail: true,
    });
  });

  test("pending email verification shows verify-email and hides primary auth", () => {
    expect(resolveAuthRouteAccess(emailPending, false)).toEqual({
      canAccessAuthRoutes: true,
      canUsePrimaryAuth: false,
      canVerifyEmail: true,
    });
  });

  test("pending MFA exposes neither verify-email nor primary auth", () => {
    expect(resolveAuthRouteAccess(mfaPending, false)).toEqual({
      canAccessAuthRoutes: true,
      canUsePrimaryAuth: false,
      canVerifyEmail: false,
    });
  });
});
