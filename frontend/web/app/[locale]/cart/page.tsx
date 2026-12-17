import { Suspense } from "react";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";

import { CartSkeleton } from "@/components/cart/cart-skeleton";
import { CartViewLoader } from "@/components/cart/cart-view-loader";
import { routing } from "@/i18n/routing";

/**
 * Strona koszyka web (#550, spec `docs/design/550.md`).
 *
 * Dostępna dla gościa i zalogowanego klienta pod `/{locale}/cart`.
 */
export default async function CartPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  return (
    <main className="flex w-full flex-col gap-5 p-5 sm:px-10 sm:py-7">
      <Suspense fallback={<CartSkeleton />}>
        <CartViewLoader />
      </Suspense>
    </main>
  );
}
