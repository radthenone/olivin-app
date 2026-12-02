import { cn } from "@/lib/utils";

/**
 * Wordmark „Olivin”: pierścionek z oliwinem (wariant B) jako „O” i „livin”
 * krojem `font-display` italic.
 *
 * Rozmiar ustala rodzic przez klasę `text-*` w `className`; znak skaluje się
 * razem z napisem (wysokość jednej linii). W ciemnym motywie widać kruszec na
 * ciemne tło, w jasnym na jasne — pliki z `public/brand/` buduje
 * `scripts/build-logo.mjs`.
 *
 * Args:
 *   className: Dodatkowe klasy, np. rozmiar `text-2xl`.
 *
 * Returns:
 *   Element z rolą obrazka i etykietą „Olivin”.
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      aria-label="Olivin"
      className={cn(
        "inline-flex items-end font-display italic leading-none text-foreground",
        className,
      )}
      role="img"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- SVG marki nie wymaga optymalizacji next/image */}
      <img
        alt=""
        aria-hidden="true"
        className="h-lh w-auto dark:hidden"
        src="/brand/glyph-on-light.svg"
      />
      {/* eslint-disable-next-line @next/next/no-img-element -- jak wyżej */}
      <img
        alt=""
        aria-hidden="true"
        className="hidden h-lh w-auto dark:block"
        src="/brand/glyph-on-dark.svg"
      />
      <span aria-hidden="true">livin</span>
    </span>
  );
}
