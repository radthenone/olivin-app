import type { Route } from "next";
import Link from "next/link";
import type { Collection } from "@olivin/api/generated/apps/schemas";
import type { Locale } from "@olivin/i18n";

/**
 * Siatka kafelków kolekcji na stronie `/{locale}/collections` (#549).
 *
 * Cały kafelek to link do strony kolekcji. Wygląd wg `docs/design/style.md`
 * („Kafelek kolekcji”): obraz 4:3 bez zdjęcia, bo API go nie wystawia, a pod
 * nim nazwa i opis, jeśli kolekcja go ma. Etykiety („Limitowana” i rabat
 * promocyjny) stoją obok siebie w jednym rogu obrazu.
 */
export function CollectionGrid({
  collections,
  limitedLabel,
  locale,
  promotionLabels,
}: {
  collections: Collection[];
  limitedLabel: string;
  locale: Locale;
  promotionLabels?: Record<string, string>;
}) {
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {collections.map((collection) => {
        const promotionLabel = promotionLabels?.[collection.id];
        const hasBadge = collection.isLimited || Boolean(promotionLabel);

        return (
          <li key={collection.id}>
            <Link
              className="group flex flex-col gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring"
              href={`/${locale}/collections/${collection.slug}` as Route}
            >
              <div
                aria-hidden={hasBadge ? undefined : true}
                className="relative aspect-[4/3] rounded-lg border border-border bg-linear-160 from-card to-muted transition-colors group-hover:border-muted-foreground"
              >
                {hasBadge && (
                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    {collection.isLimited && (
                      <span className="rounded-sm bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground">
                        {limitedLabel}
                      </span>
                    )}
                    {promotionLabel && (
                      <span className="rounded-sm bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground">
                        {promotionLabel}
                      </span>
                    )}
                  </div>
                )}
              </div>
              <div className="flex flex-col gap-0.5">
                <h2 className="font-display text-2xl italic text-foreground transition-colors group-hover:text-highlight">
                  {collection.name}
                </h2>
                {collection.description && (
                  <p className="text-sm text-muted-foreground">
                    {collection.description}
                  </p>
                )}
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
