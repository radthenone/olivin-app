// Jedno źródło prawdy dla wyglądu obu aplikacji.
//
// Dlaczego CommonJS, a nie TypeScript: tailwind.config.js jest ładowany przez
// Node bez transpilacji, więc pakiet w czystym TypeScripcie byłby stamtąd nie do
// odczytania bez kroku budowania — a ADR 0005 mówi, że pakiety konsumujemy jako
// źródło. Typy stoją obok, w index.d.ts, więc kod aplikacji nadal jest typowany.
//
// Ten plik zawiera wyłącznie dane. Przełożenie ich na konfigurację Tailwinda
// robi adapter po stronie aplikacji, bo mobile stoi na Tailwindzie v3, a web na
// v4 — patrz docs/adr/0002-tokeny-designu-jako-obiekt-typescript.md

/**
 * Paleta. Skala `olivine` to kolor główny marki, wyprowadzony w OKLCH z barwy
 * oliwinu `#9AB973` (krok 500); `brand` to złoty, metaliczny akcent biżuterii;
 * `neutral` to spokojne tła, które nie konkurują ze zdjęciami produktów.
 */
const colors = {
  olivine: {
    50: "#F4F9EE",
    100: "#E9F2DF",
    200: "#D4E8BD",
    300: "#BBD59D",
    400: "#A9C686",
    500: "#9AB973",
    600: "#759151",
    700: "#5A723A",
    800: "#44572A",
    900: "#2F3E1B",
    950: "#19230C",
  },
  brand: {
    50: "#FBF7EF",
    100: "#F4EAD5",
    200: "#E8D3A8",
    300: "#DABA78",
    400: "#CBA152",
    500: "#B8873A",
    600: "#9A6C2E",
    700: "#7A5326",
    800: "#5C3E20",
    900: "#3F2B18",
  },
  neutral: {
    0: "#FFFFFF",
    50: "#FAF9F7",
    100: "#F2F0EC",
    200: "#E4E1DB",
    300: "#CBC7BF",
    400: "#A5A099",
    500: "#7C7770",
    600: "#5B5751",
    700: "#403D39",
    800: "#2A2825",
    900: "#1A1917",
    950: "#0E0D0C",
  },
  success: { 100: "#E3F3E8", 500: "#2E7D4F", 700: "#1F5A38" },
  warning: { 100: "#FBF0DA", 500: "#B57C13", 700: "#82590C" },
  danger: { 100: "#F9E3E1", 300: "#E56356", 500: "#B3352C", 700: "#83231C" },
  info: { 100: "#E2ECF6", 500: "#2C6395", 700: "#1D486E" },
};

/**
 * Miesza kolor z tłem w sRGB, jak `color-mix(in srgb, color w%, background)`.
 * Wynik jest zwykłym hexem, bo NativeWind i test kontrastu nie znają
 * `color-mix` ani przezroczystości.
 *
 * Args:
 *   color: Kolor `#RRGGBB` nakładany na tło.
 *   background: Tło `#RRGGBB`.
 *   weight: Udział koloru od 0 do 1.
 *
 * Returns:
 *   Kolor wynikowy `#RRGGBB` wielkimi literami.
 */
function mixColors(color, background, weight) {
  const channel = (hex, i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  const mixed = [0, 1, 2].map((i) =>
    Math.round(
      channel(color, i) * weight + channel(background, i) * (1 - weight),
    ),
  );
  return `#${mixed.map((v) => v.toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}

/**
 * Buduje semantyczne role shadcn/ui i React Native Reusables dla jednego trybu.
 * Komponenty znają tylko nazwy ról, więc zmiana tutaj przestawia cały motyw na
 * webie i mobile naraz. Pary tekst–tło trzymają kontrast WCAG AA, co pilnuje
 * test w `frontend/web/scripts/`.
 *
 * Args:
 *   c: Paleta kolorów.
 *   mode: "light" albo "dark".
 *
 * Returns:
 *   Mapę nazwa roli → kolor z palety.
 */
function semanticRoles(c, mode) {
  const light = mode === "light";
  const surface = light ? c.neutral[0] : c.neutral[900];
  const text = light ? c.neutral[900] : c.neutral[50];
  const subtle = light ? c.neutral[100] : c.neutral[800];
  // Jasny oliwin ma 2.2:1 z bielą, więc na jasnym tle przycisk dostaje ciemny
  // krok 700 z białym tekstem, a na ciemnym czysty oliwin z ciemnym tekstem.
  const primary = light ? c.olivine[700] : c.olivine[500];
  const primaryText = light ? c.neutral[0] : c.neutral[950];
  // Ring musi mieć 3:1 z tłem — krok 500 tego nie daje na jasnym tle.
  const ring = light ? c.olivine[600] : c.olivine[500];
  const divider = light ? c.neutral[200] : c.neutral[800];
  const background = light ? c.neutral[50] : c.neutral[950];
  // Ciemne tła plakietek to skala zmieszana z tłem strony, jak `color-mix` na planszy (#567).
  const badge = (scale, weight) => mixColors(c[scale][500], background, weight);

  return {
    background,
    foreground: text,
    card: surface,
    "card-foreground": text,
    popover: surface,
    "popover-foreground": text,
    primary,
    "primary-foreground": primaryText,
    // Hover i aktywny stan: na ciemnym tle jaśniejszy oliwin, na jasnym ciemniejszy (style.md).
    "primary-hover": light ? c.olivine[800] : c.olivine[400],
    highlight: light ? c.olivine[700] : c.olivine[300],
    secondary: subtle,
    "secondary-foreground": text,
    muted: subtle,
    "muted-foreground": light ? c.neutral[600] : c.neutral[400],
    accent: light ? c.brand[50] : c.brand[900],
    "accent-foreground": light ? c.brand[800] : c.brand[200],
    // Tekst błędu stoi na tle i karcie, więc w ciemnym motywie potrzebuje jaśniejszego kroku.
    destructive: light ? c.danger[500] : c.danger[300],
    "destructive-foreground": light ? c.neutral[0] : c.neutral[950],
    border: divider,
    // Ramka pola to granica kontrolki — wymaga 3:1 z tłem (WCAG 1.4.11).
    input: c.neutral[500],
    ring,
    "chart-1": light ? c.olivine[600] : c.olivine[500],
    "chart-2": light ? c.brand[500] : c.brand[400],
    "chart-3": c.info[500],
    "chart-4": c.warning[500],
    "chart-5": c.danger[500],
    sidebar: surface,
    "sidebar-foreground": text,
    "sidebar-primary": primary,
    "sidebar-primary-foreground": primaryText,
    "sidebar-accent": subtle,
    "sidebar-accent-foreground": text,
    "sidebar-border": divider,
    "sidebar-ring": ring,
    // Plakietki statusu zamówienia (spec 552): para tło i tekst na grupę statusów.
    "status-info-bg": light ? c.info[100] : badge("info", 0.3),
    "status-info-fg": light ? c.info[700] : c.info[100],
    "status-ship-bg": light ? c.olivine[100] : badge("olivine", 0.25),
    "status-ship-fg": light ? c.olivine[800] : c.olivine[200],
    "status-ok-bg": light ? c.success[100] : badge("success", 0.3),
    "status-ok-fg": light ? c.success[700] : c.success[100],
  };
}

/** Role w obu trybach. Klucze obu trybów są identyczne. */
const roles = {
  light: semanticRoles(colors, "light"),
  dark: semanticRoles(colors, "dark"),
};

/**
 * Kroje: szeryfowy w nagłówkach, bezszeryfowy w treści — typowe zestawienie dla
 * biżuterii. Nazwy rodzin muszą być zarejestrowane po stronie aplikacji
 * (expo-font na mobile, next/font na web); tutaj są tylko deklaracje.
 */
const fontFamily = {
  display: ["Playfair Display", "Georgia", "serif"],
  body: ["Inter", "system-ui", "sans-serif"],
  mono: ["ui-monospace", "SFMono-Regular", "monospace"],
};

/** Skala rozmiarów: [rozmiar, wysokość linii]. */
const fontSize = {
  xs: ["12px", "16px"],
  sm: ["14px", "20px"],
  base: ["16px", "24px"],
  lg: ["18px", "28px"],
  xl: ["20px", "28px"],
  "2xl": ["24px", "32px"],
  "3xl": ["30px", "38px"],
  "4xl": ["36px", "44px"],
  "5xl": ["48px", "56px"],
  // Wordmark hero na stronie głównej web (≥ 1024 px), spec #496.
  display: ["76px", "76px"],
};

const fontWeight = {
  regular: "400",
  medium: "500",
  semibold: "600",
  bold: "700",
};

const borderRadius = {
  none: "0px",
  sm: "4px",
  md: "8px",
  lg: "12px",
  xl: "20px",
  full: "9999px",
};

/**
 * Cienie w zapisie CSS. NativeWind przekłada je na elevation na Androidzie i na
 * shadow* na iOS, więc wystarczy jeden zapis dla obu celów.
 */
const boxShadow = {
  sm: "0 1px 2px rgba(26, 25, 23, 0.06)",
  md: "0 4px 12px rgba(26, 25, 23, 0.08)",
  lg: "0 12px 32px rgba(26, 25, 23, 0.12)",
};

/** Progi responsywności — wspólne dla obu aplikacji. */
const screens = {
  sm: "640px",
  md: "768px",
  lg: "1024px",
  xl: "1280px",
  "2xl": "1536px",
};

/**
 * Dodatki do domyślnej skali odstępów Tailwinda. Świadomie nie zastępujemy jej
 * w całości — podmiana skali zerwałaby każdą klasę odstępu w obu aplikacjach
 * naraz, a zysk byłby żaden.
 */
const spacing = {
  4.5: "18px",
  13: "52px",
  18: "72px",
  22: "88px",
};

module.exports = {
  mixColors,
  colors,
  roles,
  fontFamily,
  fontSize,
  fontWeight,
  borderRadius,
  boxShadow,
  screens,
  spacing,
};
