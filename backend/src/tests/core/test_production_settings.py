"""Produkcja wymaga jawnych adresów webu i API oraz sekretu rewalidacji (#313, #314, #318, #481)."""

from __future__ import annotations

import runpy
from pathlib import Path

import pytest
from django.core.exceptions import ImproperlyConfigured

import core.settings

PRODUCTION = Path(core.settings.__file__).with_name("production.py")


@pytest.fixture(autouse=True)
def revalidate_secret(monkeypatch: pytest.MonkeyPatch):
    """Sekret rewalidacji ustawiony — testy adresów sprawdzają tylko adresy."""
    monkeypatch.setenv("REVALIDATE_SECRET", "prod-secret")


@pytest.fixture(autouse=True)
def security_env(monkeypatch: pytest.MonkeyPatch):
    """Hosty i originy CSRF ustawione — pozostałe testy sprawdzają własne zmienne."""
    monkeypatch.setenv("DJANGO_ALLOWED_HOSTS", "olivin.example,api.olivin.example")
    monkeypatch.setenv("CSRF_TRUSTED_ORIGINS", "https://olivin.example")
    monkeypatch.setenv("DJANGO_SECRET_KEY", "prod-only-key")


class TestProductionSecretKey:
    """Brak własnego `DJANGO_SECRET_KEY` w produkcji zatrzymuje start (#655)."""

    @pytest.mark.parametrize("value", [None, "", "   ", "secret_key"])
    def test_missing_or_default_secret_key_raises(
        self, monkeypatch: pytest.MonkeyPatch, value: str | None
    ):
        """Brak klucza, pusta wartość i klucz domyślny rzucają ImproperlyConfigured."""
        monkeypatch.setenv("FRONTEND_URL", "https://olivin.example")
        monkeypatch.setenv("BACKEND_URL", "https://api.olivin.example")
        if value is None:
            monkeypatch.delenv("DJANGO_SECRET_KEY")
        else:
            monkeypatch.setenv("DJANGO_SECRET_KEY", value)

        with pytest.raises(ImproperlyConfigured, match="DJANGO_SECRET_KEY"):
            runpy.run_path(str(PRODUCTION))


class TestProductionFrontendUrl:
    """Brak `FRONTEND_URL` w produkcji zatrzymuje start zamiast linków na localhost."""

    def test_missing_frontend_url_raises(self, monkeypatch: pytest.MonkeyPatch):
        """Bez `FRONTEND_URL` ustawienia produkcyjne rzucają ImproperlyConfigured."""
        monkeypatch.delenv("FRONTEND_URL", raising=False)
        monkeypatch.setenv("BACKEND_URL", "https://api.olivin.example")

        with pytest.raises(ImproperlyConfigured, match="FRONTEND_URL"):
            runpy.run_path(str(PRODUCTION))

    def test_frontend_url_set_loads(self, monkeypatch: pytest.MonkeyPatch):
        """Ustawione `FRONTEND_URL` → ustawienia produkcyjne ładują się."""
        monkeypatch.setenv("FRONTEND_URL", "https://olivin.example")
        monkeypatch.setenv("BACKEND_URL", "https://api.olivin.example")

        assert runpy.run_path(str(PRODUCTION))["DEBUG"] is False


class TestProductionBackendUrl:
    """Brak `BACKEND_URL` w produkcji zatrzymuje start (nagłówek RFC 8058, #314)."""

    def test_missing_backend_url_raises(self, monkeypatch: pytest.MonkeyPatch):
        """Bez `BACKEND_URL` ustawienia produkcyjne rzucają ImproperlyConfigured."""
        monkeypatch.setenv("FRONTEND_URL", "https://olivin.example")
        monkeypatch.delenv("BACKEND_URL", raising=False)

        with pytest.raises(ImproperlyConfigured, match="BACKEND_URL"):
            runpy.run_path(str(PRODUCTION))

    def test_plain_http_backend_url_raises(self, monkeypatch: pytest.MonkeyPatch):
        """`BACKEND_URL` bez HTTPS rzuca — RFC 8058 wymaga HTTPS, a POST po 301 ginie."""
        monkeypatch.setenv("FRONTEND_URL", "https://olivin.example")
        monkeypatch.setenv("BACKEND_URL", "http://api.olivin.example")

        with pytest.raises(ImproperlyConfigured, match="BACKEND_URL"):
            runpy.run_path(str(PRODUCTION))


class TestProductionRevalidateSecret:
    """Brak `REVALIDATE_SECRET` w produkcji ostrzega, ale nie blokuje startu (#318).

    Route `/api/revalidate` po stronie webu jeszcze nie istnieje; wymóg wróci
    razem z nim.
    """

    def test_missing_revalidate_secret_warns(self, monkeypatch: pytest.MonkeyPatch):
        """Bez sekretu ustawienia ładują się z ostrzeżeniem o wyłączonej rewalidacji."""
        monkeypatch.setenv("FRONTEND_URL", "https://olivin.example")
        monkeypatch.setenv("BACKEND_URL", "https://api.olivin.example")
        monkeypatch.delenv("REVALIDATE_SECRET", raising=False)

        with pytest.warns(RuntimeWarning, match="REVALIDATE_SECRET"):
            assert runpy.run_path(str(PRODUCTION))["DEBUG"] is False


class TestProductionAllowedHosts:
    """Brak `DJANGO_ALLOWED_HOSTS` lub wildcard `*` w produkcji zatrzymuje start (#481)."""

    def test_missing_allowed_hosts_raises(self, monkeypatch: pytest.MonkeyPatch):
        """Bez `DJANGO_ALLOWED_HOSTS` ustawienia produkcyjne rzucają ImproperlyConfigured."""
        monkeypatch.setenv("FRONTEND_URL", "https://olivin.example")
        monkeypatch.setenv("BACKEND_URL", "https://api.olivin.example")
        monkeypatch.delenv("DJANGO_ALLOWED_HOSTS", raising=False)

        with pytest.raises(ImproperlyConfigured, match="DJANGO_ALLOWED_HOSTS"):
            runpy.run_path(str(PRODUCTION))

    def test_whitespace_allowed_hosts_raises(self, monkeypatch: pytest.MonkeyPatch):
        """Same białe znaki w `DJANGO_ALLOWED_HOSTS` rzucają ImproperlyConfigured."""
        monkeypatch.setenv("FRONTEND_URL", "https://olivin.example")
        monkeypatch.setenv("BACKEND_URL", "https://api.olivin.example")
        monkeypatch.setenv("DJANGO_ALLOWED_HOSTS", "   ")

        with pytest.raises(ImproperlyConfigured, match="DJANGO_ALLOWED_HOSTS"):
            runpy.run_path(str(PRODUCTION))

    def test_wildcard_allowed_hosts_raises(self, monkeypatch: pytest.MonkeyPatch):
        """Wildcard `*` w `DJANGO_ALLOWED_HOSTS` rzuca ImproperlyConfigured."""
        monkeypatch.setenv("FRONTEND_URL", "https://olivin.example")
        monkeypatch.setenv("BACKEND_URL", "https://api.olivin.example")
        monkeypatch.setenv("DJANGO_ALLOWED_HOSTS", "olivin.example, *")

        with pytest.raises(ImproperlyConfigured, match="DJANGO_ALLOWED_HOSTS"):
            runpy.run_path(str(PRODUCTION))


class TestProductionCsrfTrustedOrigins:
    """Brak `CSRF_TRUSTED_ORIGINS` w produkcji zatrzymuje start (#481)."""

    def test_missing_csrf_trusted_origins_raises(self, monkeypatch: pytest.MonkeyPatch):
        """Bez `CSRF_TRUSTED_ORIGINS` ustawienia produkcyjne rzucają ImproperlyConfigured."""
        monkeypatch.setenv("FRONTEND_URL", "https://olivin.example")
        monkeypatch.setenv("BACKEND_URL", "https://api.olivin.example")
        monkeypatch.delenv("CSRF_TRUSTED_ORIGINS", raising=False)

        with pytest.raises(ImproperlyConfigured, match="CSRF_TRUSTED_ORIGINS"):
            runpy.run_path(str(PRODUCTION))

    def test_whitespace_csrf_trusted_origins_raises(
        self, monkeypatch: pytest.MonkeyPatch
    ):
        """Same białe znaki w `CSRF_TRUSTED_ORIGINS` rzucają ImproperlyConfigured."""
        monkeypatch.setenv("FRONTEND_URL", "https://olivin.example")
        monkeypatch.setenv("BACKEND_URL", "https://api.olivin.example")
        monkeypatch.setenv("CSRF_TRUSTED_ORIGINS", "   ")

        with pytest.raises(ImproperlyConfigured, match="CSRF_TRUSTED_ORIGINS"):
            runpy.run_path(str(PRODUCTION))


class TestProductionProxySettings:
    """Nagłówki proxy dla allauth za edge proxy w produkcji (#481)."""

    def test_proxy_ssl_headers_enabled(self, monkeypatch: pytest.MonkeyPatch):
        """Produkcja włącza USE_X_FORWARDED_HOST i SECURE_PROXY_SSL_HEADER."""
        monkeypatch.setenv("FRONTEND_URL", "https://olivin.example")
        monkeypatch.setenv("BACKEND_URL", "https://api.olivin.example")

        settings = runpy.run_path(str(PRODUCTION))

        assert settings["USE_X_FORWARDED_HOST"] is True
        assert settings["SECURE_PROXY_SSL_HEADER"] == (
            "HTTP_X_FORWARDED_PROTO",
            "https",
        )
