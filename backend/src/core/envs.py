import os

from django.core.exceptions import ImproperlyConfigured

from core.paths import PROJECT_DIR

DEV_ENV_FILES = (
    "django.env",
    "db.env",
    "cache_broker.env",
    "broker.env",
    "email.env",
    "s3.env",
    "authorization.env",
)


# Klucz roboczy z repozytorium — produkcja go odrzuca (`settings/production.py`).
DEFAULT_SECRET_KEY = "secret_key"

# `test` ustawia `docker-compose.test.yml`; pytest nadpisuje je na `testing`.
KNOWN_ENVIRONMENTS = {"development", "testing", "test", "production"}


def current_environment() -> str:
    """Nazwa środowiska z `DJANGO_ENVIRONMENT`.

    Returns:
        Nazwa małymi literami bez białych znaków; pusta, gdy zmiennej nie ma.

    Raises:
        ImproperlyConfigured: Gdy nazwa jest nieznana — literówka w `production`
            włączyłaby po cichu tryb deweloperski.
    """
    env = os.environ.get("DJANGO_ENVIRONMENT", "").strip().lower()
    if env and env not in KNOWN_ENVIRONMENTS:
        raise ImproperlyConfigured(
            f"DJANGO_ENVIRONMENT={env!r} jest nieznane; dozwolone: "
            f"{', '.join(sorted(KNOWN_ENVIRONMENTS))}."
        )
    return env


def uses_development_settings() -> bool:
    """Czy proces ma ładować ustawienia deweloperskie.

    `production` i `testing` mają pierwszeństwo przed `DJANGO_DEBUG`, którego
    domyślna wartość (`1`) włącza tryb deweloperski tylko poza nimi.

    Returns:
        `True` dla `development` oraz dla `test` i braku nazwy z `DJANGO_DEBUG=1`.
    """
    env = current_environment()
    if env in {"production", "testing"}:
        return False
    return env == "development" or os.environ.get("DJANGO_DEBUG", "1") == "1"


def load_valid_envs() -> None:
    """Ładuje pliki `.env` zależnie od `DJANGO_ENVIRONMENT`.

    Testy (`testing`) nie czytają żadnych plików — wynik nie zależy od tego,
    co leży na maszynie dewelopera. Pozostałe środowiska ładują `.env`,
    a `.envs/dev` tylko przy ustawieniach deweloperskich — klucz roboczy nie
    może zastąpić brakującego sekretu produkcji. Zmienne już ustawione
    (compose, CI) mają pierwszeństwo.

    Raises:
        ImproperlyConfigured: Gdy `.env` zmienia wybór ustawień, który zapadł
            przed jego wczytaniem.
    """
    from dotenv import load_dotenv

    if current_environment() == "testing":
        return

    # Decyzja przed `.env`, żeby była zgodna z wyborem w `settings/__init__.py`.
    development = uses_development_settings()
    load_dotenv(PROJECT_DIR / ".env")
    if uses_development_settings() != development:
        raise ImproperlyConfigured(
            "DJANGO_ENVIRONMENT i DJANGO_DEBUG z `.env` są czytane za późno, żeby "
            "wybrać ustawienia. Ustaw je w środowisku procesu (np. env_file)."
        )
    if not development:
        return
    for name in DEV_ENV_FILES:
        load_dotenv(PROJECT_DIR / ".envs/dev/backend" / name)
