from __future__ import annotations

import functools
import os
from collections.abc import Generator
from typing import NoReturn

import pytest

# Import przed pierwszym `freeze_time`: `SimpleRateThrottle.timer = time.time`
# wykonany pod zamrożonym czasem łapie `fake_time` jako metodę i każdy request
# pada na `TypeError` (widoczne przy przebiegu samego `src/tests/orders/`).
import rest_framework.throttling  # noqa: F401
from botocore.client import BaseClient
from django.core.cache import cache
from moto import mock_aws
from rest_framework.test import APIClient

from apps.accounts.models import CustomUser


PDF_LIBRARIES_SKIP_REASON = (
    "WeasyPrint nie ładuje Pango/GObject (np. Windows bez GTK) — poza CI test "
    "PDF jest pomijany; w CI brak bibliotek dalej oblewa build"
)


@functools.cache
def _pdf_libraries_missing() -> bool:
    """Czy WeasyPrint nie może załadować bibliotek systemowych (ADR 0026).

    Returns:
        bool: `True`, gdy import WeasyPrint pada na ładowaniu Pango/GObject.
    """
    try:
        import weasyprint  # noqa: F401
    except OSError:
        return True
    return False


@pytest.hookimpl(wrapper=True)
def pytest_runtest_makereport(
    item: pytest.Item, call: pytest.CallInfo[None]
) -> Generator[None, pytest.TestReport, pytest.TestReport]:
    """Porażkę z braku bibliotek PDF zamienia na skip, ale tylko poza CI.

    PDF powstaje pośrednio (wystawienie dokumentu po zapłacie, korekta przy
    zwrocie), więc testów nie da się oznaczyć z góry. Błąd przychodzi też
    opakowany, np. w `celery.exceptions.Retry`, dlatego liczy się treść
    raportu, nie typ wyjątku. Przy `CI=true` porażka zostaje, żeby zniknięcie
    bibliotek z obrazu CI było widoczne.
    """
    report = yield
    if (
        report.failed
        and os.environ.get("CI", "").lower() != "true"
        and "cannot load library" in report.longreprtext
        and _pdf_libraries_missing()
    ):
        report.outcome = "skipped"
        line = item.location[1]
        report.longrepr = (
            str(item.path),
            line + 1 if line is not None else 0,
            f"Skipped: {PDF_LIBRARIES_SKIP_REASON}",
        )
    return report


S3_MARKER_MISSING = (
    "Test woła S3 bez markera `s3`. Oznacz go `@pytest.mark.s3` "
    "(albo moduł `pytestmark = pytest.mark.s3`), żeby dostał mock z bucketami."
)


def _refuse_s3_call(*args: object, **kwargs: object) -> NoReturn:
    """Bezpiecznik: zatrzymuje każde wywołanie API boto3 w teście bez mocka.

    Raises:
        RuntimeError: Zawsze, z instrukcją dodania markera `s3`.
    """
    raise RuntimeError(S3_MARKER_MISSING)


@pytest.fixture(autouse=True)
def mock_s3_storage(request, monkeypatch):
    """Mock AWS/S3 tylko dla testów z markerem `s3`.

    Uruchomienie moto i założenie bucketów kosztuje ok. 0,5 s na test, więc
    płacą je tylko testy storage. Pozostałe dostają bezpiecznik: wywołanie
    API boto3 pada od razu z czytelnym błędem, zamiast łączyć się z prawdziwym
    S3. Podpisanie adresu nie woła API, więc działa bez mocka. Dla testów
    integracyjnych (marker `integration`) nie ma ani mocka, ani bezpiecznika,
    bo korzystają z prawdziwego S3.
    """

    if request.node.get_closest_marker("integration") is not None:
        yield
        return

    if request.node.get_closest_marker("s3") is None:
        monkeypatch.setattr(BaseClient, "_make_api_call", _refuse_s3_call)
        yield
        return

    keys_to_restore = [
        "AWS_ACCESS_KEY_ID",
        "AWS_SECRET_ACCESS_KEY",
        "AWS_SECURITY_TOKEN",
        "AWS_SESSION_TOKEN",
        "AWS_DEFAULT_REGION",
    ]
    previous_env = {key: os.environ.get(key) for key in keys_to_restore}

    os.environ["AWS_ACCESS_KEY_ID"] = "testing"
    os.environ["AWS_SECRET_ACCESS_KEY"] = "testing"
    os.environ["AWS_SECURITY_TOKEN"] = "testing"
    os.environ["AWS_SESSION_TOKEN"] = "testing"
    os.environ["AWS_DEFAULT_REGION"] = "us-east-1"

    try:
        with mock_aws():
            # Trzy buckety z ADR 0025, żeby testy widziały ten sam układ,
            # co bootstrap S3 — inaczej zapis trafiałby w nieistniejący
            # bucket i test padał na czymś innym niż sprawdza.
            import boto3

            from core.storage.buckets import ALL_BUCKETS

            s3 = boto3.client("s3", region_name="us-east-1")
            for bucket in ALL_BUCKETS:
                s3.create_bucket(Bucket=bucket.name)
            yield
    finally:
        for key, previous_value in previous_env.items():
            if previous_value is None:
                os.environ.pop(key, None)
            else:
                os.environ[key] = previous_value


@pytest.fixture(autouse=True)
def stub_translation_provider(settings):
    """Silnik tłumaczeń dostępny w każdym teście.

    Slug katalogu bierze się z angielskiego brzmienia nazwy, więc bez silnika
    nie dałoby się założyć ani kategorii, ani opublikowanego produktu. To
    odpowiednik działającego LibreTranslate w środowisku roboczym — testy,
    które sprawdzają zachowanie przy niedostępnym silniku, podmieniają to
    ustawienie u siebie.
    """

    settings.TRANSLATION_PROVIDER = "tests.shared.translation.StubProvider"


@pytest.fixture(autouse=True)
def fake_payment_provider(settings):
    """Atrapa operatora płatności zamiast Stripe w każdym teście.

    Test nie może obciążyć prawdziwej karty ani wymagać klucza w ciągłej
    integracji. Atrapa pamięta intencje i zwroty na poziomie klasy, więc
    czyści się je przed każdym testem.
    """
    from core.integrations.payments.fake import FakePaymentProvider

    settings.PAYMENT_PROVIDER = "core.integrations.payments.fake.FakePaymentProvider"
    FakePaymentProvider.reset()
    yield FakePaymentProvider
    FakePaymentProvider.reset()


@pytest.fixture(autouse=True)
def clear_throttle_history():
    """Czyści cache między testami, żeby limity żądań się nie kumulowały.

    DRF trzyma historię żądań w domyślnym cache'u, a ten w testach żyje przez
    cały przebieg. Bez czyszczenia dwudziesty test uderzający w to samo API
    dostaje 429 z powodu żądań wykonanych przez testy wcześniejsze.
    """

    cache.clear()
    yield
    cache.clear()


@pytest.fixture
def api_client() -> APIClient:
    """Niezalogowany klient API."""
    return APIClient()


@pytest.fixture
def user(db) -> CustomUser:
    """Zwykły użytkownik z hasłem."""
    return CustomUser.objects.create_user(
        email="user@test.com",
        password="testpass123!",
        first_name="Jan",
        last_name="Kowalski",
    )


@pytest.fixture
def admin_user(db) -> CustomUser:
    """Superużytkownik."""
    return CustomUser.objects.create_superuser(
        email="admin@test.com",
        password="adminpass123!",
    )


@pytest.fixture
def authenticated_client(api_client: APIClient, user: CustomUser) -> APIClient:
    """Klient API zalogowany jako `user`."""
    api_client.force_authenticate(user=user)
    return api_client


@pytest.fixture
def consent_documents(db) -> dict:
    """Bieżące wersje wszystkich rodzajów dokumentów zgód — wymagane do rejestracji."""
    from apps.consents.models import ConsentKind
    from tests.factories.consents import ConsentDocumentFactory

    return {
        kind: ConsentDocumentFactory(kind=kind, version=f"{kind}-2026")
        for kind in ConsentKind.values
    }
