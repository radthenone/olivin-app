# Design audit — 2026-12-14

- Design system: TpPcCt6VbCbQpciMXd2J36 (wersja 1797031949-0bc3); canvasy: home: EXzMn9oVStQsm6WStn9Yrs (wersja 1797196950-b8cc, kopia DS: aktualna)
- Sync: aktualny (`meta.ref` = `dev@aacf7a7`; od tego commita 0 zmian w `frontend/packages/tokens` i `frontend/web/src/components/ui`)
- Ostrzeżenie: indeks DS bez Cover (w `project/components/`, brak w `meta.components`). To okładka DS (`@dsCard`, tylko `preview.html`); dopisanie do indeksu by ją zepsuło, więc bez akcji.
- Kod: ceee237 (origin/dev; worktree `chore/greeting` na tym samym commicie)
- Zakres odczytu: indeks DS (tokeny, komponenty, assety), manifest kanwy i lista assetów, nawigacja i sekcja hero `Main.dc.html`, końcówka `Mobile.dc.html`, spec 495. Nieodczytane: widoki login/register i arkusz konta w `Mobile.dc.html` (pozycje oznaczone „do potwierdzenia”).
- Nie wykonano: commit, push, `create-task`, notatki i komentarze na planszach, edycja artefaktów, wpisy w `decisions` (brak rozstrzygnięć).

## Jest w kodzie, brakuje w designie

- collections-web (`/[locale]/collections/[slug]`): produkty kolekcji. Brak widoku na `Main.dc.html` (`collprod` jest tylko na mobile). Issue: brak. Akcja: notatka na planszy Main, po zgodzie.
- products-web (`/[locale]/products`): lista katalogu z filtrami i sortowaniem, cel linku „Nowości” w spec 495. Brak widoku listy na `Main.dc.html` (`cat` to kategoria). Issue: brak (#359, #360 zamknięte). Akcja: decyzja grill (osobny widok czy `cat`), potem notatka.
- complete-web (`auth/provider/callback` + `provider-signup-form.tsx`): uzupełnienie rejestracji po Google/Facebook. Brak widoku `complete` na `Main.dc.html` (mobile ma). Issue: brak (PR #412 zamknięty). Akcja: notatka na planszy Main.
- callback-error-web: stan błędu logowania społecznościowego. Brak widoku. Issue: #418 (OPEN, obsługa URL błędu, bez designu). Akcja: decyzja, czy widok `social` ma pokazać błąd.
- products-mobile (`ProductListScreen`, `(app)/products/index.tsx`): lista katalogu bez widoku na `Mobile.dc.html`. Issue: #365 (kategorie, filtry, wyszukiwarka). Akcja: notatka przed #365.
- ProductErrorView (mobile): stan błędu produktu bez widoku. Issue: brak. Akcja: decyzja, czy wystarczy `style.md`.
- status-web (`/[locale]/status`): health check, pominięty (techniczny).

## Jest w designie, brakuje w kodzie

- cart-web, cart-mobile (spec 550): brak trasy i feature koszyka. Issue: #550 (OPEN).
- orders-web, orders-mobile (spec 552): brak listy zamówień. Issue: #552 (OPEN).
- news-web, news-mobile („Nowości” z plakietką „Nowość”): listing istnieje w `/products`, brak plakietki, daty publikacji i flagi `isNew`. Issue: #592 (OPEN).
- about-web, about-mobile: brak stron. Issue: #584 (OPEN).
- contact-web, contact-mobile: brak strony i formularza. Issue: #585 (OPEN).
- verified-mobile (spec 558): `VerifyEmailScreen` ma tylko formularz kodu, bez stanu potwierdzenia. Issue: #558 (OPEN).
- collections-mobile, collprod-mobile, nf-cat-mobile, nf-coll-mobile (spec 583): brak ekranów kolekcji i not-found na mobile. Issue: #583 (OPEN); drzewo kategorii: #365.
- start-mobile, shell-mobile (spec 498, 495): brak arkuszy menu i konta (`sheet` w `frontend/mobile` bez trafień). Issue: #498 (OPEN). Uwaga: #495 zamknięty, a spec 495 przypisuje wdrożenie mobile osobnemu issue.
- Cover (DS, `project/components/Cover`, tylko `preview.html`): brak w kodzie i w `meta.components`. Decyzja (2026-12-14): to okładka DS (`@dsCard`), nie komponent UI ani kopia hero. Bez issue i bez kodu; dopisanie do indeksu DS (`meta.components`) by ją zepsuło, więc bez akcji.
- Przycisk Apple (login/social, web i mobile): brak w kodzie i na kanwie (notatka „Apple wraca razem z #205”). Issue: #205 (OPEN, future-idea). Zgodne, bez akcji.

## Konflikty

- shell-web: ikony koszyka, zamówień i licznik „2” na planszy vs spec 495 („poza zakresem”, dochodzą razem z funkcją). Reguła stała „Układ wyznacza spec”. #550 i #552 OPEN. Decyzja (2026-12-14): ikony i licznik zostają na planszy jako stan docelowy, spec 495 opisze je jako dochodzące z #550/#552. Issue: #601.
- shell-web: ikona ulubionych na planszy vs spec 495 („poza zakresem”). Kod ma `FavoritesLink` w `storefront-shell.tsx`, #551 zamknięty. Spec nieaktualny. Akcja: aktualizacja spec 495, nie planszy. Issue: #601.
- shell-web: „O nas” i „Kontakt” na planszy vs spec 495 („poza zakresem, brak stron”). #584 i #585 OPEN. Spec nieaktualny w tej części. Decyzja (2026-12-14): zostają na planszy, spec 495 opisze je jako dochodzące z #584/#585. Issue: #601.
- home-web: panele nad hero (audyt 2026-12-12). Zamknięte: sekcja `start` na planszy to hero bez paneli.
- login-web, register-web: panel konta jako osobna strona (audyt 2026-12-12). DO POTWIERDZENIA: widoki nieodczytane.
- start-mobile: arkusz konta z koszykiem, ulubionymi i zamówieniami (audyt 2026-12-12). DO POTWIERDZENIA: fragment `Mobile.dc.html` nieodczytany.

## Assety

- Tylko w DS: brak (17 z 17 assetów DS ma wpis w `assets`).
- Tylko w repo: brak (wszystkie pliki w `frontend/web/public/brand/`, `frontend/mobile/assets/brand/` i `frontend/web/app/icon.svg` są zmapowane).
- Różny sha256: brak (17 z 17 równych). Indeks DS nie ma `source_sha256`, więc porównano `sha256`; dla SVG też zgodne.
- Tylko na planszy: kanwa `6b801002f418ef075465ef5a89680a19` (webp, 45304 B, sha256 `276d2b8c…`). Brak trafienia w DS i w repo. Brak odwołania na `Main.dc.html` i `Mobile.dc.html` (sierota na kanwie). Treść: wczesny wariant logo „Olivin” (srebrny pierścień z oliwinowym kamieniem jako „O”). Decyzja (2026-12-14): nieużywany wczesny wariant logo, bez akcji.
- Plansza `Main.dc.html` (hero) wskazuje `/_blob/099231ae…`, sha256 `149368f5…` = `hero-wide-1856.webp` (bajt w bajt). Trafienie po sha256, więc nie „Tylko na planszy”. Bez akcji.

## Stany ekranów

Stan wyliczony wg modułu `arch:design-link`: `spec` z pola `screens`, stan issue speca z GitHuba na żywo.

| Ekran | Stan |
|-------|------|
| shell-web | implemented (#495 CLOSED) |
| home-web | implemented (#496 CLOSED) |
| category-web | draft |
| collections-web | implemented (#549 CLOSED) |
| news-web | draft |
| about-web | draft |
| contact-web | draft |
| orders-web | spec (#552 OPEN) |
| login-web | implemented (#486 CLOSED) |
| register-web | implemented (#487 CLOSED) |
| cart-web | spec (#550 OPEN) |
| favorites-web | implemented (#551 CLOSED) |
| product-web | draft |
| code-web | implemented (#486 CLOSED) |
| code-confirm-web | implemented (#486 CLOSED) |
| forgot-web | draft |
| reset-confirm-web | draft |
| verify-web | implemented (#487 CLOSED) |
| verified-web | implemented (#487 CLOSED) |
| social-web | draft |
| mfa-web | draft |
| nf-cat-web | draft |
| nf-coll-web | draft |
| nf-prod-web | draft |
| shell-mobile | implemented (#495 CLOSED), ale arkusze w #498 OPEN |
| start-mobile | spec (#498 OPEN) |
| collections-mobile | spec (#583 OPEN) |
| collprod-mobile | spec (#583 OPEN) |
| news-mobile | draft |
| about-mobile | draft |
| contact-mobile | draft |
| orders-mobile | spec (#552 OPEN) |
| login-mobile | draft |
| register-mobile | draft |
| cart-mobile | spec (#550 OPEN) |
| favorites-mobile | implemented (#551 CLOSED) |
| product-mobile | draft |
| code-mobile | draft |
| code-confirm-mobile | draft |
| forgot-mobile | draft |
| reset-confirm-mobile | draft |
| verify-mobile | draft |
| verified-mobile | spec (#558 OPEN) |
| social-mobile | draft |
| mfa-mobile | draft |
| complete-mobile | draft |
| profile-mobile | draft |
| settings-mobile | draft |
| nf-cat-mobile | spec (#583 OPEN) |
| nf-coll-mobile | spec (#583 OPEN) |
| nf-prod-mobile | draft |

Podsumowanie: 51 ekranów. implemented 12, spec 10, draft 29.

## Do polishu

- brak (w `.ai/design.json` nie ma `components`).

## Pytania do rozstrzygnięcia (grill, bez zapisu w `decisions`)

1. ~~Ikony koszyka i zamówień oraz licznik na planszy: ukryć do #550/#552, czy zmienić spec 495?~~ Rozstrzygnięte: zmiana spec 495 (#601).
2. ~~„O nas” i „Kontakt” w nawigacji: zostają (#584/#585) i spec 495 do aktualizacji?~~ Rozstrzygnięte: zostają, spec 495 do aktualizacji (#601).
3. Lista katalogu web: osobny widok, czy wystarczy `cat`?
4. ~~Cover: komponent DS, czy hero domenowy?~~ Rozstrzygnięte: okładka DS, bez kodu.
5. ~~Asset `6b801002…` (nieużywany wariant logo): usunąć z kanwy czy przenieść do DS?~~ Rozstrzygnięte: bez akcji.

## Poprawki w Claude Design przed `/kit-ai:design-link`

1. Main: usunąć licznik „2” przy koszyku. Ikony koszyka i zamówień ukryć do #550/#552 (albo po pytaniu 1).
2. Main: dodać widoki `complete` (web) i `collprod` (web). Lista katalogu według pytania 3.
3. Mobile: widok listy katalogu przed #365.
4. DS: Cover bez akcji. To okładka DS (`@dsCard`, tylko `preview.html`); dopisanie do indeksu by ją zepsuło.
5. Kanwa: `6b801002…` nieużywany na planszach; bez akcji.
6. Poza CD (repo): aktualizacja spec 495 (ulubione, koszyk, zamówienia, „O nas”/„Kontakt”) przez `design-spec`, issue #601.

Pominięte: status-web (techniczny). Stan ekranu błędu produktu zostaje do decyzji.
