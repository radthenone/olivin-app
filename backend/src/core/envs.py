import os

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


def uses_development_settings() -> bool:
    """Czy proces ma ładować ustawienia deweloperskie.

    `production` i `testing` mają pierwszeństwo przed `DJANGO_DEBUG`, którego
    domyślna wartość (`1`) włącza tryb deweloperski tylko poza nimi.

    Returns:
        `True` dla `development` oraz dla innego środowiska z `DJANGO_DEBUG=1`.
    """
    env = os.environ.get("DJANGO_ENVIRONMENT", "").lower()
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
    """
    from dotenv import load_dotenv

    if os.environ.get("DJANGO_ENVIRONMENT", "").lower() == "testing":
        return

    # Decyzja przed `.env`, żeby była zgodna z wyborem w `settings/__init__.py`.
    development = uses_development_settings()
    load_dotenv(PROJECT_DIR / ".env")
    if not development:
        return
    for name in DEV_ENV_FILES:
        load_dotenv(PROJECT_DIR / ".envs/dev/backend" / name)
