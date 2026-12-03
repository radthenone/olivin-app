"""Testy konfiguracji kontenerów Celery i serializacji migracji (#507)."""

from __future__ import annotations

from pathlib import Path

import yaml

REPO_ROOT = Path(__file__).resolve().parents[4]
CELERY_ENTRYPOINT = (
    REPO_ROOT / "docker" / "scripts" / "backend" / "celery" / "celery-entrypoint.sh"
)
DOCKER_COMPOSE = REPO_ROOT / "docker-compose.yml"


class TestCeleryDockerConfig:
    """Weryfikacja entrypointu Celery i zależności w `docker-compose.yml`."""

    def test_celery_entrypoint_does_not_run_migrations(self) -> None:
        """Entrypoint Celery nie uruchamia `manage.py migrate`."""
        content = CELERY_ENTRYPOINT.read_text(encoding="utf-8")

        assert "migrate" not in content

    def test_celery_worker_waits_for_healthy_django(self) -> None:
        """Usługa `olivin-celery-worker` czeka na zdrowy `olivin-django`."""
        compose = yaml.safe_load(DOCKER_COMPOSE.read_text(encoding="utf-8"))
        worker = compose["services"]["olivin-celery-worker"]

        assert worker["depends_on"]["olivin-django"] == {
            "condition": "service_healthy",
        }
