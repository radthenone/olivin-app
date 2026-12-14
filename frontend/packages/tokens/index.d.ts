/** Skala odcieni indeksowana liczbowo, np. `colors.brand[500]`. */
export type ColorScale = Record<string, string>;

export interface Colors {
  olivine: ColorScale;
  brand: ColorScale;
  neutral: ColorScale;
  success: ColorScale;
  warning: ColorScale;
  danger: ColorScale;
  info: ColorScale;
}

/** Para: rozmiar czcionki i wysokość linii, w zapisie akceptowanym przez Tailwind. */
export type FontSizeEntry = readonly [size: string, lineHeight: string];

/** Semantyczne role shadcn/RNR, np. `primary`, `muted-foreground`. */
export type SemanticRoles = Record<string, string>;

/** Miesza kolor `#RRGGBB` z tłem w sRGB; `weight` to udział koloru od 0 do 1. */
export declare function mixColors(
  color: string,
  background: string,
  weight: number,
): string;
export declare const colors: Colors;
/** Role w trybie jasnym i ciemnym — oba tryby mają te same klucze. */
export declare const roles: { light: SemanticRoles; dark: SemanticRoles };
export declare const fontFamily: Record<string, string[]>;
export declare const fontSize: Record<string, FontSizeEntry>;
export declare const fontWeight: Record<string, string>;
export declare const borderRadius: Record<string, string>;
export declare const boxShadow: Record<string, string>;
export declare const screens: Record<string, string>;
export declare const spacing: Record<string, string>;
