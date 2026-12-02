# Start i katalog publiczne, konto i koszyk za logowaniem

Aplikacja mobilna otwiera się publicznym ekranem startowym. Start, katalog produktów (lista i karta), kategorie, kolekcje, nowości oraz arkusze menu i konta są dostępne bez logowania. Arkusz konta pokazuje niezalogowanemu przyciski „Zaloguj się" i „Załóż konto", które otwierają ekrany stosu. Profil, ustawienia konta, uzupełnianie profilu, ulubione, lista zamówień i koszyk są za logowaniem.

Grupa `(app)` zostaje pod `Stack.Protected guard={auth.isAuthenticated}`. Nowa grupa `(public)` bez guardu zawiera `products/` oraz arkusze `menu` i `account` z `presentation: "formSheet"`. Start zostaje w `app/index.tsx`, który już jest poza guardem. `(app)/home.tsx` znika. Bramka uzupełnienia profilu zostaje w `(app)/_layout.tsx` i działa tylko na ekranach za logowaniem.

Strona zamówienia gościa i kasa gościa zostają na web, zgodnie z [ADR 0038](0038-linki-z-maili-na-jedna-domene-webu-auth-kodem.md). Koszyk gościa nie wchodzi do aplikacji, bo token koszyka nie przechodzi między app a web. To odstępstwo od `CONTEXT.md` (Cart: „web i mobile”): koszyk gościa nadal żyje na backendzie, ale UI koszyka gościa w app nie istnieje. ADR 0030 mówi o miejscu przechowywania, nie o UI. ADR 0042 rozszerza 0038 o ekran startowy, którego 0038 nie wymienia.

`index` przestaje kierować niezalogowanego na `/login`, a zalogowanego na `/home`. Oboje widzą start. Przepływy MFA, weryfikacji e-mail i provider-signup zostają bez zmian.

## Considered Options

- **Wszystko za logowaniem (stan obecny).** Odrzucone: start ma być wejściem do katalogu bez konta, a arkusz konta z przyciskiem logowania musi być publiczny.
- **Osobny guard w każdym ekranie.** Odrzucone: logika dostępu rozproszona po ekranach, łatwo o lukę. `Stack.Protected` zostaje jedynym strażnikiem.
- **Koszyk gościa w aplikacji.** Odrzucone: kasa gościa jest na web (ADR 0038). Koszyk gościa w app rozdzieliłby koszyk, bo token nie przechodzi między app a web.
- **Widok zamówienia gościa w aplikacji.** Odrzucone: link „Zobacz zamówienie" z maila prowadzi na web (ADR 0038).
- **Formularz logowania w arkuszu konta.** Odrzucone: logowanie to ekran stosu (spec 495). Formularz w arkuszu dublowałby ekran logowania.

## Consequences

- Zmiana zachowania: otwarcie aplikacji nie wymusza logowania. Niezalogowany widzi start i katalog.
- Trasy `/products` i `/products/<slug>` nie zmieniają adresów, bo nazwy grup nie wchodzą do URL. Linki z zewnątrz działają bez zmian.
- Ikony menu i konta pojawiają się tylko na starcie i na liście katalogu. Pozostałe ekrany mają nagłówek z przyciskiem powrotu.
- Spec [495](../design/495.md) podaje trasy ikon i arkuszy w `app/_layout.tsx` i `(app)/_layout.tsx`. Od tej decyzji arkusze są w `(public)`. Spec 498 to zmienia.
- Zamówienie gościa: backend ma `GET /orders/{number}/` z parametrem `?email=`. Token dostępu z ADR 0038 jeszcze nie istnieje. Mobile go nie wymaga.
- Ulubione są przypisane do użytkownika, więc działają tylko dla zalogowanego.
- Motyw mobile pozostaje jasny do #494. Start dostaje ciemny motyw z ról po #494.
- Testy: Maestro smoke dla startu i arkusza konta (ADR 0020).
