import { create } from "zustand";

export type VerifyEmailHoldState = {
  /** Ekran weryfikacji zostaje otwarty, mimo że sesja już się zalogowała. */
  isHeld: boolean;
  /** Włącza trzymanie ekranu przed odpowiedzią allauth, która zakłada sesję. */
  hold: () => void;
  /** Zdejmuje trzymanie po kliknięciu przycisku, po błędzie albo po odmontowaniu ekranu. */
  release: () => void;
};

/**
 * Trzyma ekran weryfikacji e-maila po udanym potwierdzeniu.
 *
 * Dlaczego istnieje:
 * odpowiedź 200 allauth zakłada sesję, a osłony root i `(auth)` zdejmują ekran,
 * zanim użytkownik zobaczy potwierdzenie. Flaga mówi im, żeby zostawiły ekran
 * do kliknięcia przycisku.
 */
export const useVerifyEmailHoldStore = create<VerifyEmailHoldState>((set) => ({
  isHeld: false,
  hold: () => set({ isHeld: true }),
  release: () => set({ isHeld: false }),
}));
