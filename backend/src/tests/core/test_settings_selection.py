"""Wybór ustawień w `core.settings` zależnie od środowiska (#655)."""

from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path

import pytest
from django.core.exceptions import ImproperlyConfigured

from core.envs import uses_development_settings

SRC_DIR = Path(__file__).resolve().parents[2]

PRODUCTION_ENV = {
    "DJANGO_ENVIRONMENT": "production",
    "DJANGO_SECRET_KEY": "prod-only-key",
    "FRONTEND_URL": "https://olivin.example",
    "BACKEND_URL": "https://api.olivin.example",
    "DJANGO_ALLOWED_HOSTS": "olivin.example,api.olivin.example",
    "CSRF_TRUSTED_ORIGINS": "https://olivin.example",
    "REVALIDATE_SECRET": "prod-secret",
}

# Zmienne systemu potrzebne interpreterowi; reszta środowiska maszyny
# (Taskfile dotenv, CI) nie może wpływać na wynik.
SYSTEM_VARIABLES = ("PATH", "SYSTEMROOT", "TEMP", "TMP", "HOME", "USERPROFILE")

PROBE = """
import json, sys
from pathlib import Path
import core.paths
core.paths.PROJECT_DIR = Path(sys.argv[1])
from django.conf import settings
print(json.dumps({
    "DEBUG": settings.DEBUG,
    "SECRET_KEY": settings.SECRET_KEY,
    "ALLOWED_HOSTS": settings.ALLOWED_HOSTS,
    "INSTALLED_APPS": list(settings.INSTALLED_APPS),
}))
"""


# Start jak w gunicornie (`django.setup`) albo w workerze Celery (dodatkowo
# konfiguracja logowania Celery), potem błąd z tracebackiem na wskazanym loggerze.
LOG_PROBE = """
import logging, sys
from pathlib import Path
import core.paths
core.paths.PROJECT_DIR = Path(sys.argv[1])
import django
django.setup()
if LOGGER.startswith("celery"):
    from core.celery import app
    app.log.setup(loglevel="INFO")
try:
    raise RuntimeError("boom-656")
except RuntimeError:
    logging.getLogger(LOGGER).error("failure-656", exc_info=True)
"""


@pytest.fixture
def project_dir(tmp_path: Path) -> Path:
    """Katalog projektu z deweloperskim kluczem w `.envs/dev`."""
    dev_envs = tmp_path / ".envs/dev/backend"
    dev_envs.mkdir(parents=True)
    (dev_envs / "django.env").write_text("DJANGO_SECRET_KEY=dev-file-key\n")
    return tmp_path


def load_settings(
    project_dir: Path, env: dict[str, str], probe: str = PROBE
) -> subprocess.CompletedProcess[str]:
    """Ładuje `core.settings` w świeżym procesie, jak przy starcie aplikacji.

    Args:
        project_dir: Katalog, z którego czytane są pliki `.env`.
        env: Zmienne środowiskowe procesu (poza systemowymi).
        probe: Kod wykonywany w procesie.

    Returns:
        Wynik procesu; przy sukcesie stdout kończy się linią JSON z ustawieniami.
    """
    system = {key: os.environ[key] for key in SYSTEM_VARIABLES if key in os.environ}
    return subprocess.run(
        [sys.executable, "-c", probe, str(project_dir)],
        cwd=SRC_DIR,
        env={
            **system,
            "DJANGO_SETTINGS_MODULE": "core.settings",
            "PYTHONIOENCODING": "utf-8",
            **env,
        },
        capture_output=True,
        text=True,
        encoding="utf-8",
        timeout=60,
        check=False,
    )


def loaded(result: subprocess.CompletedProcess[str]) -> dict:
    """Ustawienia z udanego startu.

    Args:
        result: Wynik `load_settings`.

    Returns:
        Słownik wybranych ustawień.
    """
    assert result.returncode == 0, result.stderr
    return json.loads(result.stdout.strip().splitlines()[-1])


class TestProductionSelection:
    """`DJANGO_ENVIRONMENT=production` zawsze daje ustawienia produkcyjne."""

    @pytest.mark.parametrize("debug", [None, "0", "1"])
    def test_production_ignores_debug_flag(self, project_dir: Path, debug: str | None):
        """Brak, `0` ani `1` w `DJANGO_DEBUG` nie włącza ustawień deweloperskich."""
        env = dict(PRODUCTION_ENV)
        if debug is not None:
            env["DJANGO_DEBUG"] = debug

        settings = loaded(load_settings(project_dir, env))

        assert settings["DEBUG"] is False
        assert settings["SECRET_KEY"] == "prod-only-key"
        assert "*" not in settings["ALLOWED_HOSTS"]
        assert not {"silk", "debug_toolbar"} & set(settings["INSTALLED_APPS"])

    def test_missing_secret_key_ignores_dev_env_file(self, project_dir: Path):
        """Bez klucza start pada, zamiast wziąć klucz z `.envs/dev`."""
        env = {k: v for k, v in PRODUCTION_ENV.items() if k != "DJANGO_SECRET_KEY"}

        result = load_settings(project_dir, env)

        assert result.returncode != 0
        assert "ImproperlyConfigured: DJANGO_SECRET_KEY" in result.stderr

    def test_production_only_in_dotenv_raises(self, project_dir: Path):
        """`production` wpisane tylko w `.env` zatrzymuje start zamiast dać debug."""
        (project_dir / ".env").write_text("DJANGO_ENVIRONMENT=production\n")

        result = load_settings(project_dir, {})

        assert result.returncode != 0
        assert "ImproperlyConfigured: DJANGO_ENVIRONMENT" in result.stderr


class TestProductionErrorLogging:
    """Błędy na produkcji zostawiają traceback w logach kontenera (#656)."""

    @pytest.mark.parametrize("logger", ["django.request", "apps.orders.tasks"])
    def test_error_with_traceback_goes_to_stdout(self, project_dir: Path, logger: str):
        """Przy `DEBUG=False` błąd żądania i aplikacji trafia z tracebackiem na stdout."""
        probe = f"LOGGER = {logger!r}\n{LOG_PROBE}"

        result = load_settings(project_dir, PRODUCTION_ENV, probe)

        assert result.returncode == 0, result.stderr
        assert "failure-656" in result.stdout
        assert "Traceback (most recent call last)" in result.stdout
        assert "RuntimeError: boom-656" in result.stdout

    def test_celery_task_error_is_logged_with_traceback(self, project_dir: Path):
        """Po konfiguracji logowania Celery błąd zadania nadal ma traceback.

        Strażnik regresji: przechodzi też bez `LOGGING` w `production.py`, bo
        worker sam konfiguruje `root`.
        """
        probe = f"LOGGER = 'celery.app.trace'\n{LOG_PROBE}"

        result = load_settings(project_dir, PRODUCTION_ENV, probe)

        assert result.returncode == 0, result.stderr
        output = result.stdout + result.stderr
        assert "failure-656" in output
        assert "RuntimeError: boom-656" in output


class TestEnvironmentName:
    """Nazwa środowiska jest normalizowana, a nieznana zatrzymuje start."""

    @pytest.mark.parametrize("name", ["prod", "staging"])
    def test_unknown_environment_raises(
        self, monkeypatch: pytest.MonkeyPatch, name: str
    ):
        """Nieznana nazwa rzuca, zamiast włączyć tryb deweloperski."""
        monkeypatch.setenv("DJANGO_ENVIRONMENT", name)

        with pytest.raises(ImproperlyConfigured, match="DJANGO_ENVIRONMENT"):
            uses_development_settings()

    @pytest.mark.parametrize("name", ["production ", " Production"])
    def test_production_name_is_normalized(
        self, monkeypatch: pytest.MonkeyPatch, name: str
    ):
        """Białe znaki i wielkość liter nie wyłączają trybu produkcyjnego."""
        monkeypatch.setenv("DJANGO_ENVIRONMENT", name)
        monkeypatch.delenv("DJANGO_DEBUG", raising=False)

        assert uses_development_settings() is False

    def test_compose_test_environment_is_not_development(
        self, monkeypatch: pytest.MonkeyPatch
    ):
        """`test` z `DJANGO_DEBUG=0` (`docker-compose.test.yml`) jest dozwolone."""
        monkeypatch.setenv("DJANGO_ENVIRONMENT", "test")
        monkeypatch.setenv("DJANGO_DEBUG", "0")

        assert uses_development_settings() is False


class TestDevelopmentSelection:
    """Tryb deweloperski działa jak dotąd."""

    @pytest.mark.parametrize("env", [{}, {"DJANGO_ENVIRONMENT": "development"}])
    def test_development_loads_debug_and_dev_env_file(
        self, project_dir: Path, env: dict[str, str]
    ):
        """Środowisko robocze i domyślne ładują debug oraz pliki `.envs/dev`."""
        settings = loaded(load_settings(project_dir, env))

        assert settings["DEBUG"] is True
        assert settings["SECRET_KEY"] == "dev-file-key"
        assert "silk" in settings["INSTALLED_APPS"]
