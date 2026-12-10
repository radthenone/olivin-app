"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useSession } from "@olivin/features/auth";
import {
  EU_DELIVERY_COUNTRIES,
  isEuDeliveryCountry,
  saveDeliveryCountryCookie,
  saveProfileDeliveryCountry,
  type DeliveryCountry,
} from "@olivin/features/catalog";

import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

/**
 * Przełącznik kraju dostawy na dole panelu sklepu (ADR 0035, #363, #495).
 *
 * Prezentuje listę wyłącznie 27 państw członkowskich Unii Europejskiej.
 * Wybór zapisuje się w ciasteczku `delivery_country` i natychmiast odświeża
 * komponenty serwerowe (router.refresh). Waluta wynika wyłącznie z kraju.
 *
 * U zalogowanego klienta zmiana zapisuje kraj również w profilu klienta.
 * W razie błędu zapisu profilu ciasteczko i wybór w select nie są cofane,
 * a użytkownik widzi komunikat błędu.
 *
 * Początkowy kraj przychodzi z serwera (cookie `delivery_country` czytane
 * w `DeliveryCountrySwitchLoader`), więc stan nie wymaga efektu i po
 * przeładowaniu nie ma mignięcia domyślnego kraju.
 */
export function DeliveryCountrySwitch({
  initialCountry,
}: {
  initialCountry: DeliveryCountry;
}) {
  const t = useTranslations("delivery");
  const router = useRouter();
  const { isAuthenticated } = useSession();
  const [country, setCountry] = React.useState<DeliveryCountry>(initialCountry);
  const [error, setError] = React.useState<string | null>(null);
  // Przełącznik stoi i w panelu, i w menu mobilnym, więc id musi być unikalne.
  const selectId = React.useId();
  const [syncedInitial, setSyncedInitial] =
    React.useState<DeliveryCountry>(initialCountry);

  // Kraj z serwera zmienia się bez remontażu (np. po zalogowaniu profil
  // nadpisuje cookie i router.refresh dostarcza nowy props). Stan z props
  // synchronizujemy w trakcie renderu, nie kasując komunikatu błędu.
  if (syncedInitial !== initialCountry) {
    setSyncedInitial(initialCountry);
    setCountry(initialCountry);
  }

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    if (!isEuDeliveryCountry(value)) {
      return;
    }

    setCountry(value);
    saveDeliveryCountryCookie(value);
    setError(null);
    router.refresh();

    if (isAuthenticated) {
      void saveProfileDeliveryCountry(value).catch(() => {
        setError(t("saveError"));
      });
    }
  };

  // Kontrolka wg wzorca pola ze style.md: etykieta nad polem, pole `h-11`
  // na pełną szerokość panelu.
  return (
    <div className="flex flex-col gap-1.5">
      <Label
        className="text-sm font-normal text-muted-foreground"
        htmlFor={selectId}
      >
        {t("shipTo")}
      </Label>
      <Select
        className="h-11 bg-background/40 px-3.5 text-base text-foreground md:text-base"
        id={selectId}
        name="deliveryCountry"
        onChange={handleChange}
        value={country}
      >
        {EU_DELIVERY_COUNTRIES.map((c) => (
          <option key={c} value={c}>
            {t(`countries.${c}`)}
          </option>
        ))}
      </Select>
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
