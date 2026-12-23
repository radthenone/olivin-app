"""
Base Django settings for Olivin project.

These settings are common to all environments.
"""

import os

from core.envs import DEFAULT_SECRET_KEY, load_valid_envs
from core.paths import SRC_DIR

load_valid_envs()

# SECURITY WARNING: keep the secret key used in production secret!
SECRET_KEY = str(os.environ.get("DJANGO_SECRET_KEY", DEFAULT_SECRET_KEY))

# SECURITY WARNING: don't run with debug turned on in production!
DEBUG = os.environ.get("DJANGO_DEBUG", "1") == "1"

# Internationalization
LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_I18N = True
USE_TZ = True

# Default primary key field type
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# Templates
TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [SRC_DIR / "templates"],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

ROOT_URLCONF = "core.urls"
WSGI_APPLICATION = "core.wsgi.application"

# Django Superuser
DJANGO_SUPERUSER_USERNAME = str(os.environ.get("DJANGO_SUPERUSER_USERNAME", "admin"))
DJANGO_SUPERUSER_EMAIL = str(
    os.environ.get("DJANGO_SUPERUSER_EMAIL", "admin@example.com")
)
DJANGO_SUPERUSER_PASSWORD = str(os.environ.get("DJANGO_SUPERUSER_PASSWORD", "admin123"))

# ISO standards
COUNTRIES_FIRST = ["PL", "US", "GB", "DE", "FR", "IT", "ES"]
PHONENUMBER_DEFAULT_REGION = "PL"
PHONENUMBER_DEFAULT_FORMAT = "INTERNATIONAL"

# Tłumaczenia treści katalogu (ADR 0027). Domyślnie silnik deweloperski —
# produkcja wskazuje DeepL jawnie, żeby pomyłka w konfiguracji kosztowała
# gorsze tłumaczenie, a nie rachunek u dostawcy.
TRANSLATION_PROVIDER = str(
    os.environ.get(
        "TRANSLATION_PROVIDER",
        "core.integrations.translation.libre.LibreTranslateProvider",
    )
)
LIBRETRANSLATE_URL = str(
    os.environ.get("LIBRETRANSLATE_URL", "http://olivin-libretranslate:5000/translate")
)
LIBRETRANSLATE_API_KEY = str(os.environ.get("LIBRETRANSLATE_API_KEY", ""))
DEEPL_API_KEY = str(os.environ.get("DEEPL_API_KEY", ""))
DEEPL_API_URL = str(
    os.environ.get("DEEPL_API_URL", "https://api-free.deepl.com/v2/translate")
)

# Kurs euro dla klienta z Unii (ADR 0019, ADR 0027). NBP nie wymaga klucza.
EXCHANGE_RATE_PROVIDER = str(
    os.environ.get(
        "EXCHANGE_RATE_PROVIDER",
        "core.integrations.exchange_rate.nbp.NbpProvider",
    )
)

# Operator płatności (ADR 0012, ADR 0027). Kwoty i status zapłaty liczy
# backend; klient dostaje wyłącznie sekret intencji dla komponentu operatora.
PAYMENT_PROVIDER = str(
    os.environ.get(
        "PAYMENT_PROVIDER",
        "core.integrations.payments.stripe.StripeProvider",
    )
)
STRIPE_SECRET_KEY = str(os.environ.get("STRIPE_SECRET_KEY", ""))
STRIPE_WEBHOOK_SECRET = str(os.environ.get("STRIPE_WEBHOOK_SECRET", ""))

# Sekret endpointu rewalidacji keszu katalogu na webie (`/api/revalidate`,
# ADR 0034, #318). Pusty (dev, testy) → backend nie woła webu.
REVALIDATE_SECRET = str(os.environ.get("REVALIDATE_SECRET", ""))

# Kanał push (issue #202, ADR 0027). Domyślnie donikąd — dev/test nic nie
# wysyłają; produkcja wskazuje Expo jawną konfiguracją.
PUSH_PROVIDER = str(
    os.environ.get(
        "PUSH_PROVIDER",
        "core.integrations.push.noop.NoopPushProvider",
    )
)
EXPO_PUSH_URL = str(
    os.environ.get("EXPO_PUSH_URL", "https://exp.host/--/api/v2/push/send")
)
EXPO_ACCESS_TOKEN = str(os.environ.get("EXPO_ACCESS_TOKEN", ""))
