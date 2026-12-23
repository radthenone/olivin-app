import os

from split_settings.tools import include, optional

from core.envs import uses_development_settings

base_settings = [
    "components/apps.py",
    "components/middleware.py",
    "components/database.py",
    "components/cache.py",
    "components/auth.py",
    "components/storage.py",
    "components/celery.py",
    "components/email.py",
    "components/security.py",
    "components/session.py",
    "components/shop.py",
    "components/allauth/__init__.py",
    "base.py",
]

env = os.environ.get("DJANGO_ENVIRONMENT", "").lower()

if env == "testing":
    include(*base_settings, "testing.py")
elif uses_development_settings():
    include(*base_settings, "development.py", optional("local.py"))
else:
    # Bez `local.py`: importuje on `development.py`, więc włączyłby `DEBUG`.
    include(*base_settings, "production.py")
