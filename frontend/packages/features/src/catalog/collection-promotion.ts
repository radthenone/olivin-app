import type { Promotion } from "@olivin/api/generated/apps/schemas";

/**
 * Wylicza najwyższy bezwarunkowy rabat procentowy dla danej kolekcji.
 *
 * Reguła spójna z wyceną w `apps/promotions/services.py`: promocja liczy się
 * tylko wtedy, gdy jest procentowa (`kind === "percent"`), obejmuje kolekcję
 * po `id`, nie wymaga statusu premium (`requiresPremium === false`) i nie ma
 * progu wartości koszyka (`minCartValue === null`).
 *
 * Args:
 *     collectionId: Identyfikator kolekcji.
 *     promotions: Lista aktywnych promocji bez kodu.
 *
 * Returns:
 *     Najwyższy procent rabatu (np. `20`) albo `null`, gdy żadna promocja nie pasuje.
 */
export function getCollectionPromotionPercent(
  collectionId: string,
  promotions: readonly Promotion[],
): number | null {
  let maxPercent: number | null = null;

  for (const promotion of promotions) {
    if (
      promotion.kind !== "percent" ||
      promotion.requiresPremium ||
      promotion.minCartValue !== null ||
      !promotion.collections.includes(collectionId)
    ) {
      continue;
    }

    if (maxPercent === null || promotion.value > maxPercent) {
      maxPercent = promotion.value;
    }
  }

  return maxPercent;
}
