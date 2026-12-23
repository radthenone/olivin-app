from __future__ import annotations

import pytest

from core.storage.utils import sync_buckets


@pytest.fixture(autouse=True)
def mock_s3_storage():
    """Wyłącza globalny mock S3 — testy integracyjne mają używać prawdziwego S3."""

    yield


@pytest.fixture(scope="session")
def synced_buckets() -> None:
    """Zakłada buckety w pustym S3, żeby test nie zależał od kolejności modułów."""
    result = sync_buckets()
    assert result.success, result.errors
