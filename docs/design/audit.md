# Design audit — 2026-12-10

- Design system: TpPcCt6VbCbQpciMXd2J36 (wersja 1796920003-33f5); canvasy: home: EXzMn9oVStQsm6WStn9Yrs (kopia DS: stara — kopia 1796918172-85ae, ale `tokens.json` identyczny po sha256; odśwież kopię DS na canvasie)
- Sync: aktualny (`meta.ref` = `dev@aacf7a7`; od tego commita bez zmian w `frontend/packages/tokens` i `frontend/web/src/components/ui`)
- Kod: ae2d22f
- `.ai/design.json` niekompletny: plansza `Mobile.dc.html` ma stan `sheet` z widokami `login`, `register`, `cart`, `fav`, `colls`, `collprod`, `news`, `about`, `contact`, `orders`, a `screens` ma dla niej tylko `start-mobile`. Do uzupełnienia ponownym `/kit-ai:design-link`.

## Jest w kodzie, brakuje w designie
- Karta produktu (web, mobile): brak widoku na planszach — `frontend/web/app/[locale]/products/[slug]/page.tsx`, `frontend/mobile/app/(app)/products/[slug].tsx` — notatka na planszy: dopisana
- login-web: ekran wpisania kodu z e-maila; plansza ma tylko przycisk „Wyślij mi kod logowania” — `frontend/web/app/[locale]/login/code/page.tsx`, `login/code/confirm/page.tsx`, `frontend/mobile/app/(auth)/login-code.tsx` — notatka na planszy: dopisana
- login-web: reset hasła; plansza ma tylko link „Nie pamiętasz hasła?” — `frontend/web/app/[locale]/reset-password/page.tsx`, `reset-password/confirm/page.tsx`, `frontend/mobile/app/(auth)/forgot-password.tsx`, `reset-password.tsx` — notatka na planszy: dopisana
- register-web: weryfikacja e-maila po rejestracji — `frontend/web/app/[locale]/register/verify/page.tsx`, `frontend/mobile/app/(auth)/verify-email.tsx` — notatka na planszy: dopisana
- register-web: dokończenie rejestracji po Google/Facebook — `frontend/web/app/[locale]/auth/provider/callback/page.tsx`, `frontend/web/src/components/auth/provider-signup-form.tsx`, `frontend/mobile/app/(auth)/provider-signup.tsx` — notatka na planszy: dopisana
- start-mobile: profil, ustawienia konta, uzupełnienie profilu, MFA — `frontend/mobile/app/(app)/profile.tsx`, `account-settings.tsx`, `profile-completion.tsx`, `frontend/mobile/app/(auth)/mfa.tsx` — notatka na planszy: dopisana
- Strony „nie znaleziono” (kategoria, kolekcja, produkt) — `frontend/web/app/[locale]/*-not-found/page.tsx` — notatka na planszy: dopisana
- Komponenty Card, Checkbox, Form, Label, Select, Skeleton bez odpowiednika w DS (DS ma Button i Input) — `frontend/web/src/components/ui/` — tylko w raporcie (dojdą przez `/design-sync`, uruchamia człowiek)

Pominięte: `frontend/web/app/[locale]/status/page.tsx` (techniczna strona health checku).

## Jest w designie, brakuje w kodzie
- collections-web: lista wszystkich kolekcji; link `/{locale}/collections` prowadzi na 404 — `Main.dc.html` widok `colls`; `frontend/web/src/components/shell/shell-links.tsx:22`, brak `frontend/web/app/[locale]/collections/page.tsx` — issue #549
- cart-web (i mobile `sheet: cart`): ekran koszyka — `Main.dc.html` widok `cart`, `Mobile.dc.html` arkusz `cart`; backend `cart/` — issue #550
- favorites-web (i mobile `sheet: fav`): ekran ulubionych — `Main.dc.html` widok `fav`, `Mobile.dc.html` arkusz `fav`; backend `favorites/` — issue #551
- orders-web (i mobile `sheet: orders`): lista zamówień — `Main.dc.html` widok `orders`, `Mobile.dc.html` arkusz `orders`; backend `orders/` — issue #552
- login-web: przycisk Apple — `Main.dc.html` widok `login`; backend ma tylko Google i Facebook (`backend/src/core/settings/components/allauth/socialaccount.py:45`) — bez issue: reguła stała „Zachowanie wyznacza kod”, istnieje #205 (future-idea)
- about-web, contact-web: strony „O nas” i „Kontakt” — `Main.dc.html` widoki `about`, `contact` — bez issue: brak backendu i stron, tak też w `docs/design/495.md` i `498.md`
- Mobile kolekcje i nowości (`colls`, `collprod`, `news`) — `Mobile.dc.html` — bez nowego issue: pokrywa #365

## Konflikty
- shell-web: „Nowości” prowadzi do `/products`, „O nas” i „Kontakt” pominięte, ikony koszyka, ulubionych i zamówień poza zakresem — reguła stała „Układ wyznacza spec” (`docs/design/495.md`)
- home-web: panele nad hero zastąpione osobnymi stronami — reguła stała „Układ wyznacza spec” (`docs/design/496.md`)
- login-web, register-web: panel konta jako osobna strona w kolumnie treści — reguła stała „Układ wyznacza spec” (`docs/design/486.md`, `487.md`)
- start-mobile: arkusze zamiast nakładek, konto niezalogowanego bez koszyka, ulubionych i zamówień — reguła stała „Układ wyznacza spec” (`docs/design/498.md`, ADR 0042)

Spece istnieją, ale pola `screens.*.spec` w `.ai/design.json` są puste: do podpięcia przez `/kit-ai:design-spec`.

## Assety
- Tylko w DS: brak
- Tylko w repo: brak
- Różny sha256: brak

## Stany ekranów
| Ekran | Stan |
|-------|------|
| shell-web | draft |
| home-web | draft |
| category-web | draft |
| collections-web | draft |
| news-web | draft |
| about-web | draft |
| contact-web | draft |
| orders-web | draft |
| login-web | draft |
| register-web | draft |
| cart-web | draft |
| favorites-web | draft |
| start-mobile | draft |

Wszystkie ekrany są w stanie `draft`, bo żaden nie ma `spec`. Po podpięciu speców: shell-web (#495), home-web (#496), login-web (#486) i register-web (#487) będą `implemented` (issue zamknięte), start-mobile (#498) będzie `spec` (issue otwarte).

## Do polishu
- brak
