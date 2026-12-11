# Design audit — 2026-12-12

- Design system: TpPcCt6VbCbQpciMXd2J36 (wersja 1796923015-1f9f); canvasy: home: EXzMn9oVStQsm6WStn9Yrs (wersja 1797029970-0547, kopia DS: aktualna)
- Sync: aktualny (`meta.ref` = `dev@aacf7a7`; od tego commita bez zmian w `frontend/packages/tokens` i `frontend/web/src/components/ui`)
- Kod: fa921ba
- `.ai/design.json` niekompletny: `Mobile.dc.html` ma w `screen` wartość `collprod` (produkty kolekcji), bez wpisu w `screens`. Do uzupełnienia ponownym `/kit-ai:design-link`.

## Jest w kodzie, brakuje w designie
- brak

Komponenty UI web (`frontend/web/src/components/ui/`): Button, Card, Checkbox, Form, Input, Label, Select i Skeleton są w DS (`project/components/*`, wersja 1796923015-1f9f). Poprawka z 2026-12-12: pierwsza wersja raportu błędnie zgłaszała tu Card, Checkbox, Form, Label, Select i Skeleton jako brakujące, bo audyt czytał z wersji 1796923015-1f9f tylko `meta.components` w `project/tokens.json` i karty `project/api/components/*` (obie wymieniają tylko Button i Input; karty `api/*` strona generuje dopiero przy zapisie na stronie), a nie katalog `project/components/`.

Pominięte: `frontend/web/app/[locale]/status/page.tsx` (techniczna strona health checku).

Pozycje z audytu 2026-12-10 (karta produktu, logowanie kodem, reset hasła, weryfikacja e-maila, rejestracja po Google/Facebook, MFA, profil, ustawienia i uzupełnienie profilu na mobile, strony „nie znaleziono”) mają teraz ekrany na planszach (`product`, `code`, `codeConfirm`, `forgot`, `resetConfirm`, `verify`, `verified`, `social`, `mfa`, `complete`, `profile`, `settings`, `nfCat`, `nfColl`, `nfProd`).

## Jest w designie, brakuje w kodzie
- collections-web: lista wszystkich kolekcji; link `/{locale}/collections` prowadzi na 404 — `Main.dc.html` ekran `colls`; `frontend/web/src/components/shell/shell-links.tsx:22`, brak `frontend/web/app/[locale]/collections/page.tsx` — issue #549
- cart-web, cart-mobile: ekran koszyka — `Main.dc.html` i `Mobile.dc.html` ekran `cart`; backend `cart/` — issue #550
- favorites-web, favorites-mobile: ekran ulubionych — ekran `fav` na obu planszach; backend `favorites/` — issue #551
- orders-web, orders-mobile: lista zamówień — ekran `orders` na obu planszach; backend `orders/` — issue #552
- verified-mobile: stan potwierdzenia po weryfikacji e-maila — `Mobile.dc.html` ekran `verified`; `frontend/mobile/src/features/auth/screens/VerifyEmailScreen.tsx` ma tylko formularz kodu (web ma stan sukcesu w `frontend/web/src/components/auth/verify-email-form.tsx:107`) — issue #558
- collections-mobile, nf-cat-mobile, nf-coll-mobile oraz `collprod`: kolekcje i kategorie na mobile — `Mobile.dc.html` ekrany `colls`, `collprod`, `nfCat`, `nfColl`; w `frontend/mobile/app/` brak ekranów kategorii i kolekcji — bez nowego issue: pokrywa #365
- login-web, social-web (i mobile): przycisk Apple — `Main.dc.html`, `Mobile.dc.html`; backend ma tylko Google i Facebook (`backend/src/core/settings/components/allauth/socialaccount.py:45`) — bez issue: reguła stała „Zachowanie wyznacza kod”, istnieje #205 (future-idea)
- about-web, contact-web (i mobile): strony „O nas” i „Kontakt” — ekrany `about`, `contact` — bez issue: brak backendu i stron, tak też w `docs/design/495.md` i `498.md`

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
| product-web | draft |
| code-web | draft |
| code-confirm-web | draft |
| forgot-web | draft |
| reset-confirm-web | draft |
| verify-web | draft |
| verified-web | draft |
| social-web | draft |
| mfa-web | draft |
| nf-cat-web | draft |
| nf-coll-web | draft |
| nf-prod-web | draft |
| shell-mobile | draft |
| collections-mobile | draft |
| news-mobile | draft |
| about-mobile | draft |
| contact-mobile | draft |
| orders-mobile | draft |
| login-mobile | draft |
| register-mobile | draft |
| cart-mobile | draft |
| favorites-mobile | draft |
| product-mobile | draft |
| code-mobile | draft |
| code-confirm-mobile | draft |
| forgot-mobile | draft |
| reset-confirm-mobile | draft |
| verify-mobile | draft |
| verified-mobile | draft |
| social-mobile | draft |
| mfa-mobile | draft |
| complete-mobile | draft |
| profile-mobile | draft |
| settings-mobile | draft |
| nf-cat-mobile | draft |
| nf-coll-mobile | draft |
| nf-prod-mobile | draft |

Wszystkie 50 ekranów jest w stanie `draft`, bo żaden nie ma `spec`. Po podpięciu speców: shell-web (#495), home-web (#496), login-web (#486) i register-web (#487) będą `implemented` (issue zamknięte), start-mobile (#498) będzie `spec` (issue otwarte).

## Do polishu
- brak
