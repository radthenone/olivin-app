"""
Production settings for Olivin project.
"""

import os
import warnings

from django.core.exceptions import ImproperlyConfigured

from core.envs import DEFAULT_SECRET_KEY

DEBUG = False

# Klucz podpisuje sesje i tokeny; wartość domyślna leży w repozytorium, więc
# start z nią pozwalałby każdemu podrobić podpis.
if os.environ.get("DJANGO_SECRET_KEY", "").strip() in {"", DEFAULT_SECRET_KEY}:
    raise ImproperlyConfigured(
        "DJANGO_SECRET_KEY (własny, nie domyślny) jest wymagane w produkcji."
    )

# Linki z maili muszą wskazywać kanoniczną domenę webu (ADR 0038); domyślny
# `localhost` z `components/email.py` wysłałby klientom martwe linki.
if not os.environ.get("FRONTEND_URL"):
    raise ImproperlyConfigured("FRONTEND_URL jest wymagane w produkcji.")
# Nagłówek one-click wypisu (RFC 8058) musi wskazywać publiczny adres HTTPS API.
# `http` odpada: RFC 8058 wymaga HTTPS, a `SECURE_SSL_REDIRECT` dałby 301 na POST.
if not os.environ.get("BACKEND_URL", "").startswith("https://"):
    raise ImproperlyConfigured("BACKEND_URL (https://) jest wymagane w produkcji.")
# `components/security.py` ma domyślny fallback na localhost — w produkcji
# `DJANGO_ALLOWED_HOSTS` (hosty webu i API, bez wildcarda `*`) oraz
# `CSRF_TRUSTED_ORIGINS` (origin webu) muszą być jawnie ustawione w env.
allowed_hosts = [
    host.strip()
    for host in os.environ.get("DJANGO_ALLOWED_HOSTS", "").split(",")
    if host.strip()
]
if not allowed_hosts or "*" in allowed_hosts:
    raise ImproperlyConfigured(
        "DJANGO_ALLOWED_HOSTS (bez `*`) jest wymagane w produkcji."
    )
csrf_trusted_origins = [
    origin.strip()
    for origin in os.environ.get("CSRF_TRUSTED_ORIGINS", "").split(",")
    if origin.strip()
]
if not csrf_trusted_origins:
    raise ImproperlyConfigured("CSRF_TRUSTED_ORIGINS jest wymagane w produkcji.")
# Bez sekretu backend nie woła rewalidacji katalogu na webie (ADR 0034, #318),
# więc strona produktu pokazuje nową cenę dopiero po wygaśnięciu keszu.
# Tylko ostrzeżenie: route `/api/revalidate` w Next jeszcze nie istnieje —
# wymóg (`ImproperlyConfigured`) wróci razem z nim.
if not os.environ.get("REVALIDATE_SECRET"):
    warnings.warn(
        "REVALIDATE_SECRET nie jest ustawione — rewalidacja katalogu na webie "
        "jest wyłączona.",
        RuntimeWarning,
        stacklevel=1,
    )

# Security settings
SECURE_BROWSER_XSS_FILTER = True
SECURE_CONTENT_TYPE_NOSNIFF = True
X_FRAME_OPTIONS = "DENY"

# HTTPS settings
SECURE_SSL_REDIRECT = True
# Za edge proxy (TLS): allauth buduje redirect_uri z X-Forwarded-Host i https.
# Warunek bezpieczeństwa (#418 Q2): port Django nie może być osiągalny z
# pominięciem edge proxy, a proxy musi nadpisywać X-Forwarded-Host i
# X-Forwarded-Proto od klienta (inaczej klient podrobi proto i ominie
# SECURE_SSL_REDIRECT).
USE_X_FORWARDED_HOST = True
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SECURE_HSTS_SECONDS = 31536000
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = True

# Session security
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True

# Email backend for production
EMAIL_BACKEND = "django.core.mail.backends.smtp.EmailBackend"

# Logi kontenera: przy `DEBUG=False` domyślna konfiguracja Django nie wypisuje
# nic na konsolę, więc traceback błędu 500 ginął (#656). `django` bez własnych
# handlerów propaguje do `root`, jak reszta loggerów.
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {
        "container": {
            "format": "{asctime} {levelname} {name} {message}",
            "style": "{",
        },
    },
    "handlers": {
        "stdout": {
            "class": "logging.StreamHandler",
            "stream": "ext://sys.stdout",
            "formatter": "container",
        },
    },
    "root": {"handlers": ["stdout"], "level": "INFO"},
    "loggers": {
        "django": {"handlers": [], "level": "INFO", "propagate": True},
    },
}
