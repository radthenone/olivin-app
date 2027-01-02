import { roles } from "@olivin/tokens";
import { vars } from "nativewind";

/** Składowe `r g b` koloru `#RRGGBB`, w zapisie zmiennych z `tailwind.config.js`. */
function toRgbTriple(hex: string): string {
  return [1, 3, 5]
    .map((start) => Number.parseInt(hex.slice(start, start + 2), 16))
    .join(" ");
}

/**
 * Styl przełączający role w poddrzewie na ciemne, niezależnie od motywu.
 *
 * Dlaczego istnieje:
 * hero ma zdjęcie z czarnym tłem, więc jest zawsze ciemne. Na webie robi to
 * klasa `dark` na sekcji, a w NativeWind zmienne podane przez `vars`.
 */
export const darkScopeStyle = vars(
  Object.fromEntries(
    Object.entries(roles.dark).map(([name, hex]) => [
      `--role-${name}`,
      toRgbTriple(hex),
    ]),
  ),
);

/**
 * Dodaje przezroczystość do koloru roli, dla stylów, które nie przyjmują klas.
 *
 * Args:
 *     color: Kolor roli `#RRGGBB`.
 *     alpha: Krycie od 0 do 1.
 *
 * Returns:
 *     Kolor `#RRGGBBAA`.
 */
export function withAlpha(color: string, alpha: number): string {
  const channel = Math.round(alpha * 255).toString(16);
  return `${color}${channel.padStart(2, "0")}`;
}
