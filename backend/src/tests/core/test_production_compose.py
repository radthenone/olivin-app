"""Testy źródeł zmiennych środowiskowych w `docker-compose.prod.yml` (#655)."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import pytest
import yaml

REPO_ROOT = Path(__file__).resolve().parents[4]
BASE_COMPOSE = REPO_ROOT / "docker-compose.yml"
PRODUCTION_COMPOSE = REPO_ROOT / "docker-compose.prod.yml"
BACKEND_SERVICES = (
    "olivin-django",
    "olivin-celery-worker",
    "olivin-celery-beat",
    "olivin-celery-flower",
)


class Override(list[Any]):
    """Lista oznaczona w compose tagiem `!override`: zastępuje bazę, nie skleja."""


class ComposeLoader(yaml.SafeLoader):
    """Bezpieczny loader YAML, który zna tag `!override`."""


def _construct_override(loader: ComposeLoader, node: yaml.SequenceNode) -> Override:
    """Buduje listę `Override` z węzła z tagiem `!override`."""
    return Override(loader.construct_sequence(node, deep=True))


ComposeLoader.add_constructor("!override", _construct_override)


def _services(path: Path) -> dict[str, Any]:
    """Zwraca sekcję `services` z pliku compose."""
    return yaml.load(path.read_text(encoding="utf-8"), Loader=ComposeLoader)["services"]


class TestProductionComposeEnvironment:
    """Usługi backendu na produkcji nie dostają wartości deweloperskich."""

    def test_every_service_with_dev_backend_env_is_covered(self) -> None:
        """Lista usług obejmuje każdą, która w bazie czyta `.envs/dev/backend`."""
        using_dev_env = {
            name
            for name, service in _services(BASE_COMPOSE).items()
            if any("/dev/backend/" in path for path in service.get("env_file", []))
        }

        assert using_dev_env == set(BACKEND_SERVICES)

    @pytest.mark.parametrize("service_name", BACKEND_SERVICES)
    def test_env_files_replace_dev_files(self, service_name: str) -> None:
        """`env_file` zastępuje listę z bazy i wskazuje tylko pliki produkcyjne."""
        env_file = _services(PRODUCTION_COMPOSE)[service_name]["env_file"]

        assert isinstance(env_file, Override)
        assert env_file
        assert all(path.startswith("./.envs/prod/") for path in env_file)

    @pytest.mark.parametrize("service_name", BACKEND_SERVICES)
    def test_environment_is_production(self, service_name: str) -> None:
        """Usługa dostaje `DJANGO_ENVIRONMENT=production` niezależnie od plików."""
        environment = _services(PRODUCTION_COMPOSE)[service_name]["environment"]

        assert environment["DJANGO_ENVIRONMENT"] == "production"
