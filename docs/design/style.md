# Styl sklepu Olivin

Wspólny przewodnik wyglądu sklepu dla web i mobile. Każdy spec ekranu w `docs/design/<N>.md`
dziedziczy ten plik: opisuje tylko to, czym ekran się różni. Element, którego spec nie opisuje,
buduje się według wzorców z tego pliku (reguła „wg style.md”, niżej).

- Źródło: artefakt https://claude.ai/artifact/EXzMn9oVStQsm6WStn9Yrs (plansze „Hero — web”
  i „Start — mobile”, wariant znaku B).
- Tokeny: `@olivin/tokens` (`frontend/packages/tokens/`), role w `roles.dark` i `roles.light`.
- Format speców ekranów: moduł `stack:frontend:ui-structure` (Breakpointy, Sekcje, Nowe /
  zmienione tokeny, Poza zakresem).

## Motyw

- Ciemny motyw jest domyślny. Jasny jest drugi i używa tych samych nazw ról.
- Komponent zna tylko nazwy ról (`bg-background`, `text-foreground`, `border-border` …). Nie
  używa kroków skali (`neutral-950`, `olivine-300`). Wyjątek: assety znaku marki (niżej).
- Artefakt ma tylko ciemny motyw. Jasny motyw powstaje przez podmianę ról, bez osobnego
  projektu.

## Mapowanie skal z artefaktu na role

Artefakt pisze kroki skali wprost. W kodzie każdy krok ma rolę:

| W artefakcie (ciemny) | Rola w kodzie | Gdzie |
|---|---|---|
| `neutral-950` | `background` | tło strony, panelu bocznego, arkuszy |
| `neutral-50`, `neutral-100` | `foreground` | tekst, linki nawigacji, ikony |
| `neutral-300`, `neutral-400` | `muted-foreground` | nadtytuł, etykieta pola, placeholder, cena, opis |
| `neutral-900` | `card` | tło kafelka (miejsce na zdjęcie), karta podsumowania |
| `neutral-800` | `border` | separatory, ramka kafelka, ramka panelu |
| `neutral-700`, `var(--input)` | `input` | ramka pola, chipsa, przycisku obrysowego |
| `neutral-500` (hover ramki) | `muted-foreground` | ramka kontrolki obrysowej po najechaniu |
| `olivine-500` | `primary` + `primary-foreground` | przycisk główny, aktywna strona paginacji |
| `olivine-400` | `primary-hover` (nowa) | przycisk główny po najechaniu |
| `olivine-300` | `highlight` (nowa) | aktywna pozycja nawigacji, hover linku, link w tekście |
| `olivine-500` (obrys fokusu) | `ring` | `focus-visible`: obrys 2 px, odstęp 3 px |
| `brand-300` (tag kolekcji) | `accent` + `accent-foreground` | etykieta „Limitowana” |
| `danger-*` | `destructive` | błąd pola, komunikat błędu |
| `color-mix(… neutral-950 90%)` + blur | `background` z przezroczystością 90 % + `backdrop-blur` | tło panelu i arkusza nad treścią |

Nowe role (wartości w obu motywach, kontrast AA sprawdzony):

| Rola | dark | light | Kontrast |
|---|---|---|---|
| `highlight` | `olivine-300` | `olivine-700` | 11.0:1 na `background` (dark), 5.1:1 (light) |
| `primary-hover` | `olivine-400` | `olivine-800` | 9.3:1 z `primary-foreground` (dark), 8.0:1 (light) |

Role dodaje #493 w `@olivin/tokens` razem z testem kontrastu.

## Jeden akcent złota

Złoto pojawia się w jednym miejscu: linia z kamieniem pod wordmarkiem (część znaku marki)
i, wyjątkowo, etykieta kolekcji limitowanej w roli `accent`. Nie ma złotych przycisków,
ramek, ikon ani tekstów. Akcja i stan aktywny zawsze w oliwinie (`primary`, `highlight`).

## Znak marki

- Wordmark „Olivin”: pierścionek z oliwinem jako „O” (wariant B) + „livin” w `font-display`
  italic. Komponent `wordmark.tsx` (web), assety w `frontend/web/public/brand/`
  i `frontend/mobile/assets/brand/` (#497).
- Assety znaku (SVG) mogą używać kroków skali `olivine`, `brand` i `neutral` (gradienty kruszcu
  i kamienia). Poza assetami znaku obowiązują tylko role.

## Typografia

| Rola tekstu | Krój | Rozmiar (token) | Uwagi |
|---|---|---|---|
| Wordmark | `font-display` italic 400 | zależnie od miejsca | tylko komponent wordmarku |
| Hasło (hero, tytuł panelu, tytuł arkusza) | `font-display` italic 400–500 | `3xl` – `4xl` | Playfair Display |
| Nadtytuł | `font-body` 400, wersaliki, `tracking-widest` | `xs` | kolor `muted-foreground` |
| Pozycja nawigacji (kategoria) | `font-body` 400 | `base` | |
| Link, tekst pomocniczy, etykieta pola | `font-body` 400 | `sm` | |
| Tekst przycisku i pola | `font-body` 500 / 400 | `base` | 16 px, żeby iOS nie powiększał pola |
| Treść | `font-body` 400 | `sm` – `base` | |

- Playfair Display tylko w wordmarku i hasłach (hasło hero, tytuł panelu, tytuł arkusza
  mobile). Reszta w Inter (`font-body`).
- Cormorant Garamond z artefaktu wypada: jego miejsca (hasło, tytuły paneli) przejmuje
  Playfair Display italic.

## Wzorce

Wymiary w tokenach Tailwinda (`h-12` = 48 px, `rounded-md` = 8 px). Każdy wzorzec ma
`focus-visible` z obrysem `ring`.

### Panel (nadtytuł, tytuł, zamknięcie)

Każdy widok treści (kategoria, kolekcje, logowanie, koszyk …) zaczyna się nagłówkiem panelu:

- nadtytuł (`xs`, wersaliki, `muted-foreground`), np. „Konto”;
- tytuł `h1` (`font-display` italic, `4xl` web / `3xl` mobile, `foreground`), np. „Zaloguj się”;
- przycisk zamknięcia po prawej: ikona X 20 px w przycisku 44 × 44 px, `rounded-md`, ramka
  `border`, `aria-label` „Zamknij panel”. Tylko gdy panel leży nad inną treścią; widok
  pod własnym adresem ma zamiast tego powrót przeglądarki.
- Odstępy: padding panelu `px-10 py-7` (web ≥ 1024), `p-5` (< 640); odstęp nagłówek–treść
  `gap-5`.
- Panel nad treścią: tło `background` 90 % + `backdrop-blur-md`, ramka `border` od strony
  treści. Przewijanie wewnątrz panelu, nagłówek stoi.

### Przycisk główny

`h-12`, pełna szerokość w formularzu, `rounded-md`, tło `primary`, tekst
`primary-foreground` `base` 500, hover `primary-hover`. Jeden przycisk główny na widok.

### Przycisk obrysowy

Jak główny, ale tło przezroczyste, ramka 1 px `input`, tekst `foreground`; hover ramki
`muted-foreground`. Akcje drugorzędne („Wyślij mi kod logowania”, „Kontynuuj z Google”).

### Przycisk-ikona

44 × 44 px (`size-11`), ikona 20–22 px, kreska 1.5, `rounded-md` (web panel) albo
`rounded-full` (mobile, pływający nad zdjęciem: tło `background` 65 % + blur, ramka `input`).
Zawsze `aria-label`. Hover koloru ikony: `highlight`.

### Link w tekście

`highlight`, podkreślenie z odstępem 3 px (`underline-offset-3`), `sm`. Np. „Załóż konto”,
„Nie pamiętasz hasła?” (to drugie bez podkreślenia, przy etykiecie pola).

### Pole formularza

- Etykieta nad polem: `sm`, `muted-foreground`; opcjonalny link po prawej w tym samym wierszu.
- Pole: `h-12`, `px-3.5`, `rounded-md`, ramka 1 px `input`, tło `background` z
  przezroczystością 40 %, tekst `foreground` `base`, placeholder `muted-foreground`.
- Fokus: ramka `ring` + poświata 3 px `ring` 25 %.
- Błąd: ramka `destructive`, komunikat pod polem `sm` `destructive`, `aria-describedby`.
- Odstęp etykieta–pole `gap-1.5`, pole–pole `gap-4`.
- Separator „lub”: dwie linie `border` z tekstem `sm` `muted-foreground` pośrodku.
- Formularz: kolumna o `max-w-md` (26–28 rem), wyśrodkowana w panelu.

### Chips i filtry

- Chip filtra: `h-10`, `px-3.5`, `rounded-full`, ramka `input`, tekst `sm` `foreground`, ikona
  strzałki w dół 14 px. Hover ramki `muted-foreground`.
- Sortowanie: ten sam chip, ale `rounded-md`, wyrównany do prawej.
- Mobile: dwa przyciski obrysowe w siatce 2 kolumn („Filtry”, „Najnowsze”).
- Chip kategorii (mobile): 112 × 48 px, `rounded-md`, aktywny: tło `primary`, tekst
  `primary-foreground`; nieaktywny: ramka `input`.

### Kafelek produktu

Link na cały kafelek: obraz 4:3 (`rounded-lg`, tło `card`, ramka `border`), pod nim wiersz
nazwa (lewo, `sm`, `foreground`) i cena (prawo, `muted-foreground`). Mobile: nazwa i cena
w dwóch wierszach, `sm`. Hover: nazwa w `highlight`. Siatka: 4 kolumny ≥ 1024, 2 kolumny
< 640, odstęp `gap-5` (web) / `gap-x-3 gap-y-4` (mobile).

### Kafelek kolekcji

Jak kafelek produktu, z etykietą w rogu obrazu: „Limitowana” w `accent`, promocja w `primary`.
Siatka 3 kolumny ≥ 1024. Hover: ramka obrazu `muted-foreground`.

### Wiersz koszyka

Obraz 84 × 84 px (`rounded-lg`, `card`), obok kolumna: nazwa i cena w wierszu (`sm`), wariant
(`xs`, `muted-foreground`), na dole stepper ilości (ramka `input`, `rounded-md`, przyciski
36 px z `aria-label`). Wiersze rozdzielone `border`. Podsumowanie: karta `p-5`, `rounded-lg`,
ramka `border`, tło `card`; wiersze kwot `sm`, rabat w `highlight`.

### Paginacja

Przyciski 40 × 40 px (web) / 44 × 44 px (mobile), `rounded-md`, ramka `border`, tekst `sm`.
Bieżąca strona: tło i ramka `primary`, tekst `primary-foreground` 500, `aria-current="page"`.
Strzałki z `aria-label` „Poprzednia strona” / „Następna strona”, wielokropek jako tekst.

## Reguła wypełniania luk („wg style.md”)

Artefakt nie pokazuje wszystkiego (np. przełącznika motywu i języka, jasnego motywu, stanów
błędu). Element, którego nie ma w artefakcie ani w specu ekranu:

1. Składa się z wzorców z tego pliku (przycisk-ikona, chip, pole …), w ich wymiarach.
2. Bierze kolory wyłącznie z ról. Nowa rola albo token tylko przez sekcję „Nowe / zmienione
   tokeny” w specu.
3. Spec, który korzysta z reguły, pisze przy elemencie „wg style.md” i jednym zdaniem jego
   zachowanie.
4. Nie pasuje żaden wzorzec → wykonawca zatrzymuje się (hand-back `needs-human`), nie
   improwizuje.

## Dostępność

- Cele dotyku ≥ 44 px (przyciski-ikony, pozycje menu mobile 48 px).
- Kontrast tekstu AA (4.5:1), kontrolek 3:1 — pilnuje `tokens-contrast.test.mjs`.
- Prawdziwe `<button>`, `<a href>`, `<label for>`; ikona dekoracyjna `aria-hidden`.
- Stan przełączników: `aria-pressed` albo `aria-current`, nie sam kolor.
