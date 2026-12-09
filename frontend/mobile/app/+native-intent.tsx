const OAUTH_CALLBACK_NAMES = ["authredirect", "oauthredirect", "authorize"];

type NativeIntent = {
  path: string;
  initial: boolean;
};

/**
 * Rozpoznaje techniczne ścieżki callbacków OAuth z Google i Facebooka.
 */
function isOAuthCallbackPath(path: string): boolean {
  try {
    const url = new URL(path, "olivin://app");
    const pathname = url.pathname.replace(/^\/+/, "");

    return (
      OAUTH_CALLBACK_NAMES.includes(url.hostname) ||
      OAUTH_CALLBACK_NAMES.includes(pathname)
    );
  } catch {
    return OAUTH_CALLBACK_NAMES.some((name) => path.includes(name));
  }
}

/**
 * Przepisuje techniczne deep linki zanim trafią do Expo Router.
 *
 * Podczas aktywnej sesji (`initial === false`) callback OAuth obsługuje
 * `expo-web-browser`, więc zwrócenie `null` zatrzymuje nawigację i nie
 * odmontowuje ekranu logowania w trakcie wymiany kodu na token.
 */
export function redirectSystemPath({
  path,
  initial,
}: NativeIntent): string | null {
  if (isOAuthCallbackPath(path)) {
    return initial ? "/authredirect" : null;
  }

  return path;
}
