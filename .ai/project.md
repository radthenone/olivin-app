# Overlay projektu — TYLKO unikalne informacje tego repo

> Reużywalna zasada architektoniczna (zadziałałaby w innym projekcie tej samej kategorii)?
> Nie wpisuj jej tu — zaproponuj zmianę w instruction-kit (`core:repo-first`, sekcja
> "Nowa zasada architektoniczna — dokąd ją zapisać"). Tu tylko fakty **tego** repo.

**Zasada tego pliku:** opisuje to, co JEST, nigdy to, co ma być. Plany mieszkają w zgłoszeniach na trackerze, decyzje w `docs/adr/`, słownik domeny w `CONTEXT.md`. Jeśli ten plik rozjedzie się z kodem, kod ma rację — zgłoś rozjazd zamiast budować na opisie.

## Gdzie czego szukać

| Czego szukasz                                         | Gdzie                                   |
| ----------------------------------------------------- | --------------------------------------- |
| Znaczenie pojęcia domenowego                          | `CONTEXT.md`                            |
| Dlaczego zdecydowano tak, a nie inaczej               | `docs/adr/`                             |
| Co ma powstać                                         | zgłoszenia na trackerze                 |

## Codegen

Źródło prawdy: MCP `get_codegen` / klucz `codegen: orval|none|graphql` w `.ai/project.profile.yaml` (nie ten plik).
Domyślnie `orval`. Przy `orval`: po zmianie API → uruchom komendę regeneracji klienta
(nazwa taska specyficzna dla tego repo — uzupełnij niżej) → commit klienta.

Task regeneracji klienta w tym repo: `task ovral:generate` (namespace to `ovral`, nie `orval`). Bramka offline w CI: `task ovral:check`.

### Orval — dual schema

**Nie edytuj `frontend/packages/api/generated/**` ręcznie.\*\*

| Wejście  | Plik (nie HTTP)                                                                   | Mutator               |
| -------- | --------------------------------------------------------------------------------- | --------------------- |
| Allauth  | `backend/src/allauth-schema.json` (snapshot; odśwież `task ovral:schema:allauth`) | `frontend/packages/api/src/auth-mutator.ts` |
| DRF apps | `backend/src/schema.yaml` (pilnowany przez `backend:schema:check`)                | `frontend/packages/api/src/app-mutator.ts`  |

Generowane są też schematy Zod (`.zod.ts`) dla obu wejść.

`APPS_TAGS` w `frontend/packages/api/orval.config.js` (obecnie): **`Addresses`, `Cart`, `Categories`, `Collections`, `Consents`, `Orders`, `Products`, `Profiles`, `Shipping`, `Health`**. Nowy viewset domenowy bez dopisania tagu nie trafi do klienta — cichy błąd.

Sekwencja po zmianie API: backend → migracje → regeneracja `schema.yaml` → tag w `APPS_TAGS` → `task ovral:generate` → `task lints:frontend:typecheck`.

## Git

Baza PR-ów — opcjonalnie. Bez tej linii agenci biorą `dev`, gdy nie jest w tyle za default
branchem, inaczej default branch. Wymuszenie: dopisz w osobnej linii np. `base: dev`
(sama linia, od początku wiersza).

## Ścieżki

Katalog kodu każdego Tieru — moduły Stacków odwołują się do tych kluczy zamiast zakładać
`backend/` czy `frontend/`. Stack każdego Tieru: `.ai/project.profile.yaml`. Uzupełnia
`/kit-project-begin` (MCP `list_questions`); Tier `none` — usuń linię.

- backend: `backend/`
- web: `frontend/web/`
- mobile: `frontend/mobile/`
- design-tokens: `frontend/packages/tokens/`
- routes-web: `frontend/web/app/`
- routes-mobile: `frontend/mobile/app/`
- api-generated: `frontend/packages/api/generated/`
- ui: `frontend/web/src/components/ui/`
- Taskfile: `Taskfile.yml` — główny punkt wejścia komend

## Taskfile

Preferuj `task <namespace>:<nazwa>` zamiast surowych komend Docker/bash.
Lista: `task --list`.

Główny plik `Taskfile.yml`, importy z `taskfiles/`. Istniejące namespace'y: `backend`, `db`, `mobile`, `web`, `emulator`, `shell`, `packages`, `ovral`, `test`, `lints`, `precommit`.

Argumenty tasków po `--`, np. `task db:migrations:make -- accounts`.

Przykłady: `task backend:run`, `task db:migrate`, `task test:backend-local -- src/tests/accounts/`, `task mobile:run` (Dev Client), `task ovral:generate`, `task lints:frontend:typecheck`.

Namespace `mobile:` obsługuje aplikację Expo. Namespace `lints:frontend:*` obejmuje **wszystkie** workspace'y JavaScriptu i idzie przez Turborepo.

Web: `task web:run` (dev, port 3000), `task web:build`, `task web:tokens` (regeneracja `app/tokens.css` z pakietu tokenów).

### Shell

Komendy w **bash** (Git Bash na Windowsie). Nie PowerShell.

## Komendy

- test-fast backend: `task test:backend-fast -- <ścieżki>`
- test-full backend: `task test:backend-local -- -n auto`
- smoke backend: `task backend:run` + `curl -fsS http://127.0.0.1:8020/health/`
- smoke web: `task web:up` + `curl -fsS -o /dev/null -w "%{http_code}" http://localhost:3000/pl` (oraz trasy z zakresu ticketu) + `E2E_LIVE_BACKEND=1 task web:e2e`
- smoke mobile: `task mobile:smoke`
- smoke-stop: `docker compose --profile backend --profile web stop` (zatrzymuje, nie usuwa; sieć `olivin-network` jest `external`, wolumeny zostają)

## Docker (dev)

`docker-compose.yml` definiuje **dziewięć** usług backendu (plus `olivin-web`):

| Kontener                | Rola                                   |
| ----------------------- | -------------------------------------- |
| `olivin-postgres`       | PostgreSQL 16, port hosta **5434**     |
| `olivin-redis`          | cache + broker                         |
| `olivin-s3`             | SeaweedFS (S3)                         |
| `olivin-mailhog`        | SMTP dev                               |
| `olivin-libretranslate` | silnik tłumaczeń, `LT_LOAD_ONLY=pl,en` |
| `olivin-django`         | Backend                                |
| `olivin-celery-worker`  | Celery worker                          |
| `olivin-celery-beat`    | Celery beat                            |
| `olivin-celery-flower`  | Flower                                 |

Profile: `dev`, `backend`, `full`, `local`, `test`.

Exec: `docker exec -it olivin-django <komenda>` albo task.
Testy integracyjne: `docker-compose.test.yml`, próg pokrycia **60%**.

### Porty i env

| Zmienna / usługa           | Wartość dev                                                                                               |
| -------------------------- | --------------------------------------------------------------------------------------------------------- |
| `DJANGO_PORT`              | **8020**                                                                                                  |
| Postgres host              | **5434** (`olivin-postgres`)                                                                              |
| `EXPO_PUBLIC_BACKEND_URL`  | `127.0.0.1:8020` (web / iOS)                                                                              |
| `EXPO_PUBLIC_EMULATOR_URL` | `10.0.2.2:8020` (emulator Androida)                                                                       |
| `EXPO_PUBLIC_VERSION`      | `v1` — wersjonowanie API (`URLPathVersioning`)                                                            |
| Sieć Docker                | **`olivin-network`** — musi istnieć przed `docker compose up`                                             |
| `FREE_SHIPPING_THRESHOLD`  | **50000** groszy — próg darmowej dostawy wspólny dla sklepu (`backend/src/core/settings/components/shop.py`); pusta wartość wyłącza |

Zmienne ładowane z `.env` oraz `.envs/dev/**` przez `dotenv:` w `Taskfile.yml` i `core/envs.py`; przy `DJANGO_ENVIRONMENT=testing` (pytest) `core/envs.py` nie czyta żadnego z tych plików.

### Host local (Windows)

Docker i `task` dozwolone. Po zmianie w tierze uruchom `smoke <tier>` i wpisz komendę, URL i kod HTTP do PR. `task web:run` blokuje sesję (`interactive: true`), więc agent używa `task web:up`. Stack ma stałe `container_name` i porty 8020/3000, zastępuje działający stack dev i montuje kod z checkoutu, z którego go uruchomiono (`./backend/src`, `./frontend`). Po smoke agent zatrzymuje stack (`smoke-stop`) tylko wtedy, gdy sam go postawił i żaden inny wątek go nie używa ani na niego nie czeka; zastany działający stack zostawia. Smoke nie uruchamia `down -v`, `db:clean:volumes`, `backend:clean-docker` ani `docker system prune`.

### Serwer VPS — tylko lekkie komendy

Dotyczy pracy na zdalnym serwerze (VPS, np. Mikrus), a nie na lokalnej maszynie dewelopera. Rozpoznasz go po Linuksie bez desktopu z małymi zasobami (`nproc` ≤ 2 albo `free -g` ≤ 8 GB) albo po kontenerze LXC (`systemd-detect-virt` → `lxc`). Na takim serwerze mogą działać cudze usługi produkcyjne, które nie mogą paść.

- **Nie** uruchamiaj: `docker compose up/build/run`, `task test:backend`, `test:backend-cmd`, `test:backend-watch`, `test:backend-integration`, `test:backend-build`, `task web:run` (`next dev`), `web:build`, `web:e2e`.
- **Wolno**: `task test:backend-local`, `test:backend-fast`, `test:backend-local-unit`, `lints:backend:ruff:check`, `lints:backend:typecheck`, `lints:frontend:lint:check`, `lints:frontend:typecheck`, `db:migrations:check`, `backend:schema:check`.
- Resztę weryfikuje CI na GitHubie (ten sam zestaw bez Dockera + e2e) — push brancha i sprawdź checki PR.
- Nie restartuj `dockerd` i nie czyść cudzych kontenerów ani obrazów (żadnego `docker system prune`).

## Ścieżki paczek lokalnych (opcjonalnie)

Jeśli projekt używa lokalnych forków — wpisz ścieżki tutaj. Domyślnie: brak.

## Lockfile (weryfikacja wersji)

- Backend: `backend/pyproject.toml`, `backend/uv.lock`
- Frontend: `frontend/package.json`, `frontend/bun.lock`

| Warstwa           | Wersja / narzędzie                                                           |
| ----------------- | ---------------------------------------------------------------------------- |
| Python            | 3.12.10 (`.python-version`)                                                  |
| Backend PM        | **uv** — `uv sync --extra dev`                                               |
| Django / DRF      | **6.0.8** / 3.18.1 (`uv.lock`) — Django podbity o wersję główną w #51        |
| Typecheck BE      | **Pyrefly** — `task lints:backend:typecheck`. Nie MyPy.                      |
| Lint BE           | Ruff                                                                         |
| Node              | 22.23.2 (`.nvmrc`) — React Native 0.86 wymaga ^20.19.4 albo ^22.13           |
| Frontend PM       | **Bun** — `bun install --frozen-lockfile`                                    |
| Expo / RN / React | SDK 57 / 0.86.3 / 19.2                                                       |
| Web               | Next.js 16 (Turbopack), Tailwind v4, React 19.2 (przypięty do wersji z Expo) |
| Monorepo JS       | Bun workspaces (`linker = "hoisted"`) + Turborepo 2                          |
| Styling mobile    | NativeWind 4.2 (Tailwind v3)                                                 |
| Stan              | TanStack Query (serwer) + Zustand (klient)                                   |
| Formularze        | react-hook-form + Zod                                                        |
| Testy BE          | pytest 9, markery `unit` / `integration` / `slow`                            |
| Testy FE          | **brak** — żadnego runnera w `package.json`                                  |

## Stan implementacji vs instruction-kit

Opisz tu **tylko** rozjazdy tego repo względem docelowych modułów MCP
(np. brak `apps/files` jeszcze, inny auth). Nie kopiuj stanu produktu do modules/ w kicie.

### Stan implementacji — mierzony, nie deklarowany

**Żywe:**

- `backend/src/apps/accounts` — User, Profile, Address, managery, serializery, serwisy, widoki, schematy. Testy w `backend/src/tests/accounts/`.
- `backend/src/apps/categories` — `Category` jako drzewo (rodzic jako klucz obcy do siebie, bez mptt), slug niezmienny, narzut domyślny. Panel do edycji, API **tylko do odczytu**: `GET /categories/` (drzewo zagnieżdżone, bez stronicowania) i `GET /categories/<slug>/`, oba `AllowAny`. Testy w `backend/src/tests/categories/`.
- `backend/src/apps/translations` — `Translation` (model źródłowy i pole, język, tekst, źródło `auto`/`manual`) jako relacja generyczna na produkcie, zdjęciu, kategorii i kolekcji. Dwa wyzwalacze: publikacja produktu i obchód beat co 24 h; automat nigdy nie nadpisuje poprawki ręcznej. API katalogu przyjmuje `?lang=` i `Accept-Language`, z odwrotem na polski; slug nie jest tłumaczony. Testy w `backend/src/tests/translations/`.
- `backend/src/apps/collections` — `Collection` (nazwa PL, slug niezmienny, relacja wiele-do-wielu z produktami). Panel z `filter_horizontal`, API **tylko do odczytu**: `GET /collections/` i `GET /collections/<slug>/`, `AllowAny`, wyłącznie kolekcje z co najmniej jednym opublikowanym produktem. Produkty kolekcji przez `GET /products/?collection=<slug>`. Testy w `backend/src/tests/collections/`.
- `backend/src/apps/products` — `Product` (status `draft`/`published`, kategoria-liść, materiał i próba jako `choices`, flaga produktu na zamówienie z czasem realizacji, flaga grawerunku `is_engravable` z ceną `engraving_price` w groszach — jedno wymaga drugiego, ADR 0018) oraz `ProductVariant` (SKU, kolor kruszcu, rozmiar/długość, kamień, masa kruszcu, `price` i `manual_price` jako grosze, stawka VAT albo zwolnienie z podstawą prawną). Panel z wariantami inline i akcją publikacji; API **tylko do odczytu**: `GET /products/` (opublikowane, każdy z najtańszym wariantem; filtry cech, zakres ceny, kategoria z potomkami, sortowanie `?ordering=`, wyszukiwarka `?search=`) i `GET /products/<slug>/`, oba `AllowAny`. `Gemstone` 0..n przy wariancie (rodzaj, karaty, czystość, barwa, szlif, certyfikat PDF w buckecie `documents` z adresem podpisanym na czas). `ProductImage`: oryginał w buckecie `originals`, kadr `{x,y,width,height}`, zadanie Celery z Pillow tnie i zapisuje 400/800/1600 WebP w `products`; zdjęcie w `processing` nie wychodzi przez API. Wycena ze wzoru (ADR 0022) w `apps/products/pricing.py`: `MetalRate` z cyklem `proposed`/`active`/`archived`, `CostComponent` przy wariancie, marża wariantu nadpisująca marżę kategorii, próg kosztowy. Aktywacja kursu jest akcją w panelu — archiwizuje poprzedni kurs, kolejkuje przeliczenie cen i wysyła wiadomość do właściciela. Testy w `backend/src/tests/products/`.
- `backend/src/apps/consents` — `ConsentDocument` (rodzaj `terms`/`privacy`/`marketing`, wersja unikalna w rodzaju, data obowiązywania; bieżąca = najnowsza już obowiązująca) i `Consent` (użytkownik XOR e-mail gościa, dokument, kopia wersji, data; constraint w bazie). `Consent.objects.has_current_consent(kind, user=|email=)` zwraca `False` po nowej wersji dokumentu. API: `GET /consents/documents/` (bieżące wersje, `AllowAny`, bez stronicowania) i `POST /consents/` (zalogowany na konto, gość po `email`; dokument musi być bieżący). Rejestracja **nie** wymaga zgody — wymuszenie przyjdzie z zamówieniem i osobnym biletem dla rejestracji. Testy w `backend/src/tests/consents/`.
- `backend/src/apps/inventory` — `InventoryItem`, `StockMovement` (zmiana z przyczyną) i `Reservation` (wariant, ilość, `expires_at`, status `active`/`released`/`consumed`, zamówienie). Stan to **suma ruchów**, a `InventoryItem.reserved` to **suma aktywnych, nieprzeterminowanych rezerwacji** — żadne z nich nie jest kolumną. Serwis `apps/inventory/services.py`: `reserve()` (blokada wiersza stanu, TTL 30 min, produkt na zamówienie zwraca `None`), `release()` i `consume()` (ruch `sale`). Rezerwacja przestaje trzymać stan co do sekundy wygaśnięcia — zadanie beat `expire_reservations` co 5 minut tylko porządkuje statusy. Testy w `backend/src/tests/inventory/`.
  Ruch zapisany jest nieedytowalny, korektę robi się kolejnym ruchem. Panel prowadzi magazyn, API go nie wystawia — dostępność wychodzi tylko jako `available` / `isAvailable` / `isLowStock` na wariancie. Produkt na zamówienie nie ma stanu i jest dostępny zawsze (ADR 0024). Starsze testy stanu w `backend/src/tests/products/test_inventory.py`.
- `backend/src/core/` — settings (django-split-settings), integracje, storage, utils. Health check: **`GET /health/`** (nie pod `/api/`), zwraca stan bazy, Redisa i storage.
- `backend/src/apps/orders` — **Zamówienie:** `Order` (numer losowy, nie kolejny; użytkownik albo e-mail gościa, kopia adresu, kopia metody dostawy i jej kosztu, `currency`/`exchange_rate` = PLN/1, `discount_amount`/`coupon_amount` = 0, wersja regulaminu) i `OrderItem` (kopia nazwy, SKU, ceny, VAT, grawerunku i rozmiarów — ADR 0010). Statusy `pending`→`paid`→(`in_production`)→`packed`→`shipped`→`delivered`, `cancelled`/`returned`; przejścia w mapie `ALLOWED_TRANSITIONS`, `in_production` tylko przy wyrobie na zamówienie. Przejście w `delivered` (każdą drogą przez `Order.save()`, także z panelu) zapisuje raz `delivered_at` — datę doręczenia, od której biegną terminy zwrotu; tylko do odczytu w panelu i w `GET /orders/{number}/` (`deliveredAt`). `POST /orders/` w jednej transakcji waliduje stan, zgodę na regulamin, limit gościa 10 000 zł i dostępność metody, robi snapshot, zakłada rezerwacje i czyści koszyk. `GET /orders/` tylko dla zalogowanego; `GET /orders/{number}/` gość otwiera numerem **i** `?email=`. `POST /orders/{number}/cancel/` — `pending` od razu, `paid` przez zwrot (patrz Payments). Zadania beat: `cancel_stale_orders` co godzinę. **Dokumenty sprzedaży** (ADR 0026): `SalesDocument` (rodzaj `confirmation`/`invoice`/`correction`, numer ciągły w obrębie rodzaju i roku z licznika `DocumentCounter` blokowanego `select_for_update`, rok i data wg czasu Warszawy, klucz PDF w buckecie `documents`). Zadanie `issue_sales_documents` startuje po commicie przejścia w `paid` (webhook), potwierdzenie zawsze, faktura imienna gdy `Order.invoice_requested` (pole `invoiceRequested` przy `POST /orders/`, dane nabywcy = odbiorca i adres z zamówienia); powtórka niczego nie dubluje. Sprzedawca na wydruku z ustawień `SELLER_NAME`/`SELLER_ADDRESS`/`SELLER_TAX_ID`. `GET /orders/{number}/documents/` — lista z adresem podpisanym na `S3_SIGNED_URL_TTL`, bez stronicowania, gość po `?email=`. Test równoległej numeracji wymaga Postgresa: `TEST_DATABASE=postgres` + `POSTGRES_*`, inaczej pomijany. Zamówienia gościa podpina do konta sygnał allauth `email_confirmed` — dopiero po potwierdzeniu adresu, nie przy rejestracji. **Koszyk:** `Cart` (użytkownik **albo** `session_key` gościa, ograniczenie w bazie; token wydawany przy pierwszym dodaniu pozycji w polu `cartToken` odpowiedzi, a klient podaje go z powrotem w nagłówku żądania `X-Cart-Token`) i `CartItem` (wariant, ilość ≤ 5, grawerunek, `second_size`/`second_engraving_text` dla pary). Koszyk **nie** zamraża ceny — wycena idzie z wariantu przy odczycie. Para tylko z wyrobu na zamówienie (ADR 0024). API `AllowAny`, bez stronicowania: `GET /cart/`, `POST /cart/items/`, `PATCH`/`DELETE /cart/items/{id}/`, `POST /cart/merge/` (tylko zalogowany); każda odpowiedź to cały koszyk z `discountAmount`/`couponAmount` (na razie zerowe). Sam odczyt koszyka też odświeża znacznik aktywności, najwyżej raz na dobę. Zadanie beat `purge_stale_guest_carts` co dobę kasuje koszyki gości bez aktywności 30 dni. Testy w `backend/src/tests/orders/`.
- `backend/src/apps/shipping` — `ShippingMethod` (rodzaj `courier`/`eu` — wysyłka wyłącznie kurierem, ADR 0036, strefa `PL`/`EU`, stała stawka, górna wartość zamówienia jako `max_order_value`, aktywność). Ubezpieczenia nie ma w modelu — jest wliczone w stawkę (ADR 0028). Próg darmowej dostawy to **ustawienie** `FREE_SHIPPING_THRESHOLD` (grosze, `core/settings/components/shop.py`), nie model. API **tylko do odczytu**: `GET /shipping-methods/?order_value=&zone=`, `AllowAny`, bez stronicowania — metody z kosztem policzonym dla wartości koszyka; metoda w innej walucie niż koszyk jest odfiltrowana, nie zgłaszana błędem. Mutacje wyłącznie w panelu (ADR 0021). `Shipment` (zamówienie, numer śledzenia, `declared_value`) wpisywany **wyłącznie w panelu** — adapter przewoźnika to późniejszy bilet (ADR 0027); klient widzi go tylko do odczytu jako `shipments` w `GET /orders/` i `/orders/{number}/` (numer śledzenia, `shippingMethodKind`, `createdAt`) — `declared_value` nie wychodzi przez API. Testy w `backend/src/tests/shipping/`.
- `backend/src/common/` — pola, modele bazowe w tym `TranslatableModel`, lokalizacja, pieniądze (`money/`) i slugi katalogu (`slugs.py`).
- `frontend/mobile/` — aplikacja Expo: ekrany auth (logowanie, rejestracja, MFA, weryfikacja e-mail, reset hasła, logowanie kodem), konto, profil oraz katalog produktów (trasy `products` w grupie `app/(app)`, kod w `src/features/catalog`).
- `frontend/web/` — aplikacja Next.js 16 (App Router, Tailwind v4), trasy pod `app/[locale]/`: strona główna, katalog (`products`, `categories`, `collections` ze stronami not-found) i auth (`login`, `register`, `reset-password`); poza tym `app/api/revalidate`. Bez koszyka i kasy.
- `frontend/packages/` — `@olivin/config` (tsconfig, eslint, prettier, loader env), `@olivin/tokens` (tokeny designu, CommonJS + d.ts), `@olivin/api` (klient Orval obu schematów + kontrakt transportu), `@olivin/schemas` i `@olivin/money` (**puste** szkielety).

**Puste szkielety po `startapp` — dziewięć linii kodu każdy, zero modeli, zero migracji:**

`reviews`, `notifications`

Nie zakładaj, że którakolwiek z nich cokolwiek zawiera. `Cart`, `Order`, `Payment`, stan magazynowy i rezerwacje już są.

**Nie istnieje po stronie frontendu:** `features/checkout`, `features/payments`. Mobile ma `auth`, `account`, `profile`, `catalog`, `cart`, `orders`, `favorites`, `delivery-country`; web nie ma katalogu `src/features/`.

### Co zostało z przebudowy

Wykonane: monorepo, web ze stroną główną, pakiety, bramka Orvala, tożsamość wizualna (`docs/design/style.md`). **Niewykonane:** test przeglądarkowy (#55), web w docker-compose (#56).

## Nazewnictwo w kodzie

Wszystkie identyfikatory po angielsku — klasy, funkcje, metody, zmienne, stałe, fixture,
**także `test_*` i `class Test*`**. Docstringi i komentarze po polsku. Każda klasa i funkcja
testowa ma docstring; opis zachowania idzie do docstringa, nie do nazwy.

```python
# Źle
class TestLimitWartosci:
    def test_pusty_koszyk_jest_odrzucony(self): ...

# Dobrze
class TestOrderValueLimit:
    """Limit wartości zamówienia gościa."""

    def test_empty_cart_is_rejected(self):
        """Pusty koszyk jest odrzucany przy składaniu zamówienia."""
```

- `/tdd` i inne skille: „język domeny” z `CONTEXT.md` oznacza angielskie terminy
  (`Cart`, `Order`, `CartReminder`), nie polskie definicje — nazwy testów buduj z nich.
- Egzekwowanie: ruff `D101`–`D103` dla `backend/src/tests/` (`pyproject.toml`) i reguła
  blokująca w `BUGBOT.md`.

## Odstępstwa od modułów

Świadome wyjątki tego repo od treści modułów kita — overlay ma pierwszeństwo przed bundlem.
Dopisuje `/kit-project-edit` (tryb odstępstwa), jedna linia na wyjątek:
`- <Module ID> — zamiast <X z modułu> robimy <Y>, bo <powód>.` Domyślnie: brak.

## Auth (allauth headless — nie JWT)

- Backend: django-allauth headless (klienty `browser` / `app`), MFA, social (Google, Facebook). **GitHub nie jest skonfigurowany.**
- API sesji: `_allauth/{browser|app}/v1/...` — **osobny** klient Orval (`auth-mutator.ts`).
- Mobile: nagłówek **`X-Session-Token`** + `expo-secure-store`.
- Web: cookies `sessionid` + CSRF, `credentials: include`.
- Profile i adresy przez DRF pod prefiksem **`customers/`** (`customers/profile`, `customers/addresses`) — nie zakładaj `/api/v1/profiles/`.
- Frontend: `src/core/auth/`, `src/features/auth/`, ekrany `authorize.tsx`, `oauthredirect.tsx`.
- `djangorestframework-simplejwt` jest w zależnościach, ale **nie jest używany** — pozostałość.

## Web vs mobile (Expo, stan obecny)

| Cel                             | Komenda                                                               |
| ------------------------------- | --------------------------------------------------------------------- |
| Mobile (domyślnie)              | `task mobile:run` — Dev Client + Metro `--lan --dev-client` + Android |
| Expo Go (bez modułów natywnych) | `task mobile:run:go`                                                  |
| Metro sam                       | `task mobile:metro`                                                   |
| Build Dev Client                | `task mobile:build:android`                                           |
| Regeneracja projektu natywnego  | `task mobile:prebuild:clean`                                          |
| Web                             | `task web:run` — Next dev na porcie 3000, natywnie, poza Dockerem     |

`web.output: "static"` w `app.config.js`. Platforma w kodzie przez `moduleSuffixes: [".native", ".web", ""]`. Pliki: `session-token.storage.native.ts` (SecureStore) vs `.web.ts` (cookies). Wybór klienta allauth: `frontend/mobile/src/core/config/platform/platform.ts`.

OAuth wymaga **Dev Client**, nie działa w Expo Go.

## Biblioteka komponentów UI (web)

Komponenty w `frontend/web/src/components/ui/` są czyste: nie pobierają danych, nie nawigują i nie wołają i18n. Teksty dostają przez propsy, a style biorą wyłącznie z tokenów według modułu `stack:frontend:ui-structure` z bundla. Dowolne wartości Tailwinda z liczbą albo kolorem (`-[...]`) też są literałami. Warianty `data-[state=open]:` i `aria-[...]` z shadcn są dozwolone. Układ plików jest płaski, taki jak generuje CLI shadcn. Zmieniamy go, jeśli pierwszy `/design-sync` wymusi foldery. Komponenty złożone z domeny mieszkają w `frontend/web/src/components/<obszar>/` i nie trafiają do synchronizacji z Claude Design. Mobile (RNR) trzyma te same nazwy komponentów, warianty i tokeny (ADR 0003). Tor designu jest opisany w `docs/open-decisions.md`.

## Specy layoutu (design)

Każdy spec ekranu w `docs/design/<N>.md` dziedziczy `docs/design/style.md`: role z `@olivin/tokens` i ich mapowanie ze skal artefaktu, typografię, wzorce komponentów i regułę „wg style.md”. Spec opisuje tylko to, czym ekran się różni. Elementu, którego spec nie opisuje, nie improwizujesz: budujesz go z wzorców `style.md`. Gdy żaden wzorzec nie pasuje, robisz hand-back `needs-human`. Spec szkieletu sklepu (panel boczny web, ikony i arkusze mobile): `docs/design/495.md`.

## Storage

- **Brak `apps/files`.** Storage w `backend/src/core/storage/` — S3 w każdym środowisku (SeaweedFS w dev, dowolny S3 w prod) przez `USE_S3`. Model trzyma **sam klucz obiektu**, bez hosta i bucketa; adres składa `core.storage.object_url` w warstwie serializacji.
- Buckety (ADR 0025, `core/storage/buckets.py`): `products` (odczyt publiczny), `originals` (prywatny), `documents` (prywatny, adres podpisany na czas). Nazwy przez `S3_BUCKET_PRODUCTS` / `S3_BUCKET_ORIGINALS` / `S3_BUCKET_DOCUMENTS`, czas ważności podpisu przez `S3_SIGNED_URL_TTL`. Zdjęć profilowych nie ma; pliki statyczne Django nie mają bucketa. Bootstrap: `sync_buckets()` z `docker/scripts/backend/init-s3.sh` — zakłada i nakłada polityki, **niczego nie kasuje**.
- Pipeline zdjęć (ADR 0025): klient wysyła oryginał (≤ ~2000 px, ≤ 10 MB) + kadr `{x,y,w,h}`; Celery + Pillow: crop → 400/800/1600 WebP q80–85; rekord ze statusem processing/ready; klucz bez hosta/bucketa, URL składa serializer.
- PDF (ADR 0026): WeasyPrint z szablonu `apps/orders/templates/orders/sales_document.html`, bezpośrednio z taska (`apps/orders/services/document.py`); Pango/Cairo/HarfBuzz i DejaVu w obrazie `runtime-base` i w CI. `django-weasyprint` — nie.

## Konwencje API (rozstrzygnięte 2026-09-19)

**W kodzie globalnie** (`core/settings/components/auth.py`, `core/api/`): paginacja, backendy filtrów, limity żądań i domyślna permisja. Limity trzymają historię w cache'u — `CACHES` wskazuje Redisa (`backend/src/core/settings/components/cache.py`, `REDIS_CACHE_URL`, domyślnie baza 1), bo pamięć procesu mnoży limit przez liczbę workerów. Reszta punktów niżej dotyczy widoków, które dopiero powstaną.

- Permisje: globalnie `IsAuthenticated` zostaje. `AllowAny` odczyt: products, categories, collections, aktywne promotions, shipping-methods. Koszyk gościa po `session_key`. Zapis własnych danych: zalogowany + queryset filtrowany po `request.user`. **Bez django-guardian.**
- Mutacje katalogu, promocji, kursów kruszcu, metod dostawy — **wyłącznie Django admin** (ADR 0021). Zero POST/PUT/DELETE na te zasoby w API. Staff nie ma osobnego API.
- Paginacja: `PageNumberPagination`, `page_size=24`, max 100. Mobile: `useInfiniteQuery` po `?page=N`; web: strony numerowane z URL. Cursor — nie, dopóki katalog nie liczy dziesiątek tysięcy.
- Filtry: `django-filter` po cechach z `choices` (material, fineness na Product; metal_color, size/length, stone na Variant), cena min/max, kategoria z potomkami, kolekcja; sort: cena / nowość / nazwa. Wyszukiwarka: Postgres `SearchVector`. **Bez tagów, bez Elasticsearch.** Testy jednostkowe chodzą na SQLite, więc wyszukiwarka ma szew (`apps/products/search.py`): pełny tekst na PostgreSQL, dopasowanie po fragmencie poza nim. Gałąź postgresową pokrywa test z markerem `integration`.
- Slug: jeden, angielski, z nazwy EN przy publikacji, niezmienny (zmiana = 301) — **w kodzie**: `common/slugs.py` bierze angielskie brzmienie z `Translation`, a nie z nazwy polskiej bez ogonków. Slug wpisany w panelu ma pierwszeństwo i nie rusza silnika. Bez angielskiej nazwy zapis jest odrzucany, nigdy nie ma cichego odwrotu do polskiego. Produkt dostaje adres dopiero przy publikacji — szkic ma `slug = NULL`. Web: Next i18n routing `/pl/` `/en/`, `NEXT_LOCALE`, hreflang, sitemap z API, OG, schema.org Product, robots.txt. Mobile: język z urządzenia, deep link `olivin://product/<slug>`.
- i18n interfejsu: pliki tłumaczeń web/mobile, poza bazą. Tłumaczenia treści katalogu: baza (`Translation`, ADR 0027) — **w kodzie**, silnik przez `TRANSLATION_PROVIDER` (domyślnie LibreTranslate — usługa jest w `docker-compose.yml`; produkcja DeepL).
- Throttling DRF (wbudowany): anon 60/min, user 300/min; osobny scope `auth` 10/min, włączany na widoku przez `throttle_scope` — czeka na logowanie i walidację kuponu. Stripe webhook: podpis + idempotencja przez `WebhookEvent`. Stripe Radar włączony. Limity: max 5 szt. na pozycję, gość max 10 000 zł (powyżej wymaga konta).
- Staff: TOTP obowiązkowe dla `is_staff` (allauth); e-mail do właściciela po aktywacji `MetalRate`; `LogEntry` admina jako audyt.
- Celery beat (`DatabaseScheduler` jest; aplikacja Celery ładowana z `core/__init__.py`): `propose_metal_rates` pierwszego dnia miesiąca i `translate_published_catalog` co 24 h — **w kodzie**; sprzątanie koszyków gości co dobę, rezerwacje co 5 min (TTL 30 min), `pending` > 24 h → `cancelled` co godzinę — **w kodzie**; MetalRate miesięcznie → proposed; NBP dziennie; porzucone koszyki e-mail po 24 h (opt-in). `Watch` zdarzeniowo, nie cyklicznie.
- Analityka: Umami self-hosted (kontener + baza na tym samym Postgresie), bez cookies; baner web: „niezbędne” + „marketing” (off), bez „analityczne”. Aplikacja analytics usunięta. Mobile: nic.
- Testy: backend pytest per app + factory_boy, markery, 60%; MSW w `frontend/packages/api/` wspólny web+mobile; Playwright smoke web; Maestro smoke mobile (ADR 0020). Kolejność: backend → MSW → Playwright → Maestro.
- Paczki instalowane przy bilecie, nie z góry: backend `weasyprint`, `deepl`; frontend `msw`, `expo-notifications`, `expo-file-system`, `expo-sharing`. Widget InPost odpada — ADR 0036 zastąpił paczkomaty wysyłką kurierem. **Nie**: guardian, django-weasyprint, elasticsearch, GA, Plausible CE.

## Payments

- `backend/src/apps/payments` — `Payment` (zamówienie, `intent_id` u operatora, kwota, waluta, status `pending`/`succeeded`/`failed`/`refunding`/`refunded`/`refund_failed`, przyczyna zwrotu) i `WebhookEvent` (unikalny `event_id`, rodzaj, ładunek, `processed_at`). Adapter w `core/integrations/payments/` (`PAYMENT_PROVIDER`: Stripe domyślnie, atrapa `FakePaymentProvider` w testach) z `create_intent`, `refund`, `verify_signature`.
- `POST /orders/{number}/payment/` — nowa próba na kwotę z zamówienia, odnawia rezerwacje na 30 min, zwraca `clientSecret`. `POST /payments/webhook/` (poza klientem Orval) — podpis, zdarzenie przetwarzane raz; sukces → `paid` i ruch `sale`, porażka zostawia `pending`. `POST /orders/{number}/cancel/` dla `paid` zleca zwrot (202), `cancelled` i ruch `return` dopiero po zdarzeniu zwrotu. Wpłata na zamówienie, które już nie czeka na zapłatę, albo bez towaru przy rozliczeniu — zwracana automatycznie. Panel płatności tylko do odczytu. Testy w `backend/src/tests/payments/`.
- **Brak** jakiejkolwiek zależności Stripe w `frontend/package.json` — ekrany kasy to osobny bilet.

## Integracje

Adaptery w **`core/integrations/`** — kurs kruszcu (`metal_rate/`, dostawca przez `METAL_RATE_PROVIDER`, domyślnie zastępczy `LastActiveRateProvider`, ADR 0027). Mail i allauth siedzą jeszcze w legacy `core.services.*` — nowy kod pisz pod `core/integrations/`.

## Struktura katalogów (stan obecny)

**Frontend (`frontend/` = korzeń workspace'ów Bun):** `web/`, `mobile/`, `packages/{config,tokens,api,schemas,money}`, `turbo.json`, `bunfig.toml`, `bun.lock`.

**Mobile:** `app/` (routing Expo Router), `src/core/` (w tym `core/api/transport.ts` — wstrzyknięcie transportu), `src/features/`, `src/ui/`.

**Web:** `app/` (App Router: `layout.tsx`, `page.tsx`, `providers.tsx`, `globals.css`, generowany `tokens.css`), `src/lib/` (`http.ts`, `api-transport.ts`), `scripts/generate-tokens-css.mjs`.

**Klient API:** `frontend/packages/api/generated/` — **nie edytuj ręcznie**. Wejścia Orvala to pliki `backend/src/schema.yaml` i `backend/src/allauth-schema.json`, nie HTTP.

**Backend:** `core/`, `apps/`, `common/`, `schema.yaml`, `tests/` (centralnie, nie per-app `tests.py`).

**Tokeny designu:** `@olivin/tokens` — paleta (olivine/brand/neutral i role `roles.dark`/`roles.light`), typografia, promienie, cienie, breakpointy. Adaptery: `frontend/mobile/tailwind.config.js` (v3) i `frontend/web/scripts/generate-tokens-css.mjs` → `frontend/web/app/tokens.css` (v4). Wygląd marki (role, typografia, wzorce): `docs/design/style.md`.

## CI (`.github/workflows/ci.yml`)

**Backend:** uv sync → Ruff → Pyrefly → `task db:migrations:check` → `task backend:schema:check` → `task test:backend-local -- src/ -m "not integration" -n auto`.

**Frontend:** bun frozen → guard `bun.lock` → ESLint → `task lints:frontend:ui:check` → `task web:test` → `bun test ./src` w `frontend/packages/features` i `frontend/packages/schemas` → tsc → `task ovral:check` → Prettier → `task web:e2e` (Playwright, job „Web smoke test”).

**Mobile:** bun frozen → `task mobile:smoke` (bundle web/android/ios) → `task mobile:doctor`.

**Pre-commit:** osobny job uruchamiający te same hooki co `git commit`.

**Czego CI nie robi:** testów integracyjnych w Dockerze, smoke na żywym backendzie, buildów EAS, buildu weba.

## Kontrole po zmianach

- Backend: `task test:backend-fast -- <ścieżka>`, `task lints:backend:ruff:check`, `task lints:backend:typecheck`
- Web: `task web:test`
- Mobile: `bun test ./src` w `frontend/mobile`, `task mobile:smoke`
- Frontend: `task lints:frontend:lint:check`, `task lints:frontend:typecheck`

## Bramki po ścieżkach

`kit-ai gates --run` uruchamia przed pushem komendy reguł pasujących do zmienionych plików. Testy dotknięte ticketem (`task test:backend-fast -- <ścieżki>`) sesja ticketu puszcza osobno.

- `backend/**/*.py`: `task lints:backend:ruff:check && task lints:backend:typecheck`
- `backend/**/models.py`, `backend/**/migrations/**`: `task db:migrations:check`
- `backend/**/*.py`: `task backend:schema:check`
- `frontend/**/*.ts`, `frontend/**/*.tsx`: `task lints:frontend:lint:check && task lints:frontend:typecheck`
- `frontend/web/**`: `task web:test`
- `frontend/mobile/**`: `cd frontend/mobile && bun test ./src`
