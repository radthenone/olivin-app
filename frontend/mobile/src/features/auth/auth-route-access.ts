/** Stan sesji potrzebny osłonom tras auth (podzbiór wartości z `useAuthContext`). */
export type AuthRouteState = {
  isAuthenticated: boolean;
  isUnauthenticated: boolean;
  isMfaRequired: boolean;
  isEmailVerificationRequired: boolean;
  isProviderSignupRequired: boolean;
};

export type AuthRouteAccess = {
  /** Czy root pokazuje grupę `(auth)`. */
  canAccessAuthRoutes: boolean;
  /** Czy `(auth)` pokazuje logowanie, rejestrację i resztę ekranów podstawowych. */
  canUsePrimaryAuth: boolean;
  /** Czy `(auth)` pokazuje ekran weryfikacji e-maila. */
  canVerifyEmail: boolean;
};

/**
 * Liczy, które trasy auth są dostępne dla danego stanu sesji.
 *
 * Dlaczego istnieje:
 * osłony root i `(auth)` muszą liczyć to samo. Trzymanie ekranu weryfikacji (#558)
 * odsłania ekran weryfikacji także przy zalogowanej sesji, ale ukrywa logowanie
 * i resztę ekranów podstawowych, żeby zalogowany użytkownik ich nie widział.
 *
 * Args:
 *     auth: Stan sesji z `useAuthContext`.
 *     isVerifyEmailHeld: Czy ekran weryfikacji e-maila jest trzymany po udanym potwierdzeniu.
 *
 * Returns:
 *     Flagi dostępu dla root (`canAccessAuthRoutes`) i grupy `(auth)`.
 */
export function resolveAuthRouteAccess(
  auth: AuthRouteState,
  isVerifyEmailHeld: boolean,
): AuthRouteAccess {
  const canUsePrimaryAuth =
    (auth.isUnauthenticated ||
      (!auth.isMfaRequired &&
        !auth.isEmailVerificationRequired &&
        !auth.isProviderSignupRequired)) &&
    !(isVerifyEmailHeld && auth.isAuthenticated);

  const canVerifyEmail =
    auth.isUnauthenticated ||
    auth.isEmailVerificationRequired ||
    isVerifyEmailHeld;

  const canAccessAuthRoutes =
    auth.isUnauthenticated ||
    auth.isMfaRequired ||
    auth.isEmailVerificationRequired ||
    auth.isProviderSignupRequired ||
    isVerifyEmailHeld;

  return { canAccessAuthRoutes, canUsePrimaryAuth, canVerifyEmail };
}
