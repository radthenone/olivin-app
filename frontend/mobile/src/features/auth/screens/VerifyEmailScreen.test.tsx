import { beforeEach, describe, expect, mock, test } from "bun:test";
import { renderToString } from "react-dom/server";

type VerifyEmailMutationState = {
  isSuccess: boolean;
  isPending: boolean;
  isError: boolean;
  data: { status: number } | undefined;
  mutate: () => void;
};

const idleVerifyEmailState: VerifyEmailMutationState = {
  isSuccess: false,
  isPending: false,
  isError: false,
  data: undefined,
  mutate: () => {},
};

let mockVerifyEmailState: VerifyEmailMutationState = idleVerifyEmailState;

// NativeWind ładuje react-native-css-interop, którego bun test nie daje się załadować; motyw dostaje stałą wartość.
mock.module("nativewind", () => ({
  useColorScheme: () => ({ colorScheme: "dark" }),
  colorScheme: { set: () => {}, get: () => "dark" },
}));

// @ui/primitives/Button ciągnie @rn-primitives/slot, którego plik .mjs ma JSX; bun test go nie przetworzy.
mock.module("@ui/primitives/Button", () => ({
  Button: ({ children }: { children: string }) => children,
}));

// Ikona ciągnie expo-font → expo-modules-core (natywne moduły, `__DEV__`); nie wpływa na asercje.
mock.module("@expo/vector-icons/Ionicons", () => ({
  default: () => null,
}));

mock.module("expo-router", () => ({
  Link: ({ children }: { children: string }) => children,
  useLocalSearchParams: () => ({}),
  useRouter: () => ({
    replace: () => {},
    push: () => {},
    back: () => {},
  }),
}));

// Reszta eksportów zostaje, bo mock żyje w tym samym procesie co inne pliki testów.
const actualAuth = await import("@olivin/features/auth");

mock.module("@olivin/features/auth", () => ({
  ...actualAuth,
  useVerifyEmail: () => mockVerifyEmailState,
}));

const { VerifyEmailScreen } = await import("./VerifyEmailScreen");

describe("VerifyEmailScreen", () => {
  beforeEach(() => {
    mockVerifyEmailState = idleVerifyEmailState;
  });

  test("renders the code form before verification", () => {
    const html = renderToString(<VerifyEmailScreen />);

    expect(html).toContain("Potwierdź email");
    expect(html).toContain("Wróć do logowania");
    expect(html).not.toContain("Konto gotowe");
  });

  test("renders confirmation and profile completion after verification with session (200)", () => {
    mockVerifyEmailState = {
      ...idleVerifyEmailState,
      isSuccess: true,
      data: { status: 200 },
    };

    const html = renderToString(<VerifyEmailScreen />);

    expect(html).toContain("Konto gotowe");
    expect(html).toContain("E-mail potwierdzony. Konto jest gotowe.");
    expect(html).toContain("Uzupełnij profil");
    expect(html).not.toContain("Wróć do logowania");
  });

  test("renders confirmation and sign-in after verification without session (401)", () => {
    mockVerifyEmailState = {
      ...idleVerifyEmailState,
      isSuccess: true,
      data: { status: 401 },
    };

    const html = renderToString(<VerifyEmailScreen />);

    expect(html).toContain("Konto gotowe");
    expect(html).toContain("E-mail potwierdzony. Konto jest gotowe.");
    expect(html).toContain("Zaloguj się");
    expect(html).not.toContain("Uzupełnij profil");
  });
});
