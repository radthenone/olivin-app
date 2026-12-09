"""Buckety podzielone polityką dostępu (ADR 0025)."""

from __future__ import annotations

import pytest

from core.paths import CORE_DIR
from core.storage.buckets import (
    ALL_BUCKETS,
    DOCUMENTS,
    ORIGINALS,
    PRODUCTS,
    BucketAccess,
    public_read_policy,
)
from core.storage.storages import (
    DocumentStorage,
    OriginalStorage,
    ProductStorage,
    storage_for,
)
from core.storage.urls import object_url
from core.storage.utils import sync_buckets

OLD_BUCKET_NAMES = ("static", "media", "profiles", "private-media")


class TestBucketDefinitions:
    """Trzy buckety, podział po polityce dostępu, nie po rodzaju treści."""

    def test_there_are_exactly_three(self):
        """Są dokładnie trzy buckety."""
        assert len(ALL_BUCKETS) == 3

    def test_products_is_public(self):
        """Bucket `products` jest publiczny."""
        assert PRODUCTS.access is BucketAccess.PUBLIC_READ
        assert PRODUCTS.is_public

    @pytest.mark.parametrize("bucket", [ORIGINALS, DOCUMENTS])
    def test_others_are_private(self, bucket):
        """Pozostałe buckety są prywatne."""
        assert bucket.access is BucketAccess.PRIVATE
        assert not bucket.is_public

    def test_names_are_distinct(self):
        """Nazwy bucketów są rozłączne."""
        names = [bucket.name for bucket in ALL_BUCKETS]
        assert len(set(names)) == 3


class TestPublicPolicy:
    """Publiczny odczyt obiektów, ale nie spis zawartości."""

    def test_allows_anyone_to_read_object(self):
        """Polityka wpuszcza każdego do odczytu obiektu."""
        policy = public_read_policy("products")
        statement = policy["Statement"][0]

        assert statement["Effect"] == "Allow"
        assert statement["Principal"] == {"AWS": ["*"]}
        assert statement["Action"] == ["s3:GetObject"]
        assert statement["Resource"] == ["arn:aws:s3:::products/*"]

    def test_does_not_allow_listing(self):
        """Polityka nie wpuszcza do listowania."""
        policy = public_read_policy("products")
        actions = {
            action
            for statement in policy["Statement"]
            for action in statement["Action"]
        }

        assert "s3:ListBucket" not in actions


class TestOldNamesAreGone:
    """Dotychczasowe nazwy znikają z kodu — nie zostają jako martwe klasy."""

    def test_not_among_buckets(self):
        """Starych nazw nie ma wśród bucketów."""
        names = {bucket.name for bucket in ALL_BUCKETS}

        assert names.isdisjoint(OLD_BUCKET_NAMES)

    def test_not_in_storage_module(self):
        """Starych nazw nie ma w module magazynu."""
        source = (CORE_DIR / "storage" / "storages.py").read_text(encoding="utf-8")

        for legacy in ("ProfileStorage", "PublicMediaStorage", "PrivateMediaStorage"):
            assert legacy not in source

    def test_not_in_storage_settings(self):
        """Starych nazw nie ma w ustawieniach magazynu."""
        source = (CORE_DIR / "settings" / "components" / "storage.py").read_text(
            encoding="utf-8"
        )

        assert "private-media" not in source
        assert "AWS_STORAGE_BUCKET_NAME" not in source


class TestStorageRegistry:
    """Każdy bucket ma swoją klasę magazynu — i odwrotnie."""

    @pytest.mark.parametrize(
        ("bucket", "expected"),
        [
            (PRODUCTS, ProductStorage),
            (ORIGINALS, OriginalStorage),
            (DOCUMENTS, DocumentStorage),
        ],
    )
    def test_bucket_points_to_its_storage(self, bucket, expected):
        """Bucket wskazuje swoją klasę magazynu."""
        assert isinstance(storage_for(bucket), expected)

    def test_storage_knows_its_bucket(self):
        """Magazyn zna swój bucket."""
        assert ProductStorage().bucket_name == PRODUCTS.name
        assert ProductStorage.bucket_spec is PRODUCTS

    def test_catalog_images_are_not_signed(self):
        """Zdjęcia katalogu nie podpisują adresu."""
        assert ProductStorage.querystring_auth is False

    @pytest.mark.parametrize("storage", [OriginalStorage, DocumentStorage])
    def test_private_storages_sign_url(self, storage):
        """Prywatne magazyny podpisują adres."""
        assert storage.querystring_auth is True

    def test_unknown_bucket_raises_instead_of_none(self):
        """Nieznany bucket jest błędem, a nie cichym `None`."""
        from core.storage.buckets import Bucket

        with pytest.raises(ValueError):
            storage_for(Bucket("nieznany", BucketAccess.PRIVATE, "—"))


@pytest.mark.django_db
class TestStorageReadsAndWrites:
    """Przez magazyn da się zapisać i odczytać plik.

    Wygląda na oczywiste, a nie jest: `S3Boto3Storage` ma własny atrybut
    `bucket` — zasób boto3, przez który idzie całe wejście-wyjście. Nazwanie
    tak samo naszego opisu bucketa przesłania go i wywraca każdy zapis,
    nie ruszając przy tym żadnego testu na kształt polityki.
    """

    @pytest.mark.parametrize(
        "storage_class", [ProductStorage, OriginalStorage, DocumentStorage]
    )
    @pytest.mark.s3
    def test_write_and_read_return_same_content(self, storage_class):
        """Zapis i odczyt zwracają tę samą treść."""
        from django.core.files.base import ContentFile

        storage = storage_class()
        key = storage.save("probe/olivin.txt", ContentFile(b"olivin"))

        with storage.open(key, "rb") as handle:
            assert handle.read() == b"olivin"

    @pytest.mark.parametrize(
        "storage_class", [ProductStorage, OriginalStorage, DocumentStorage]
    )
    def test_storage_sees_boto3_bucket_resource(self, storage_class):
        """Magazyn widzi zasób bucketa z boto3."""
        assert hasattr(storage_class().bucket, "Object")


@pytest.mark.django_db
class TestObjectUrl:
    """Model trzyma sam klucz; adres składa warstwa serializacji."""

    def test_public_bucket_gives_unsigned_url(self):
        """Publiczny bucket daje adres bez podpisu."""
        url = object_url(PRODUCTS, "abc/large.webp")

        assert "abc/large.webp" in url
        assert "X-Amz-Signature" not in url

    def test_private_bucket_gives_signed_url(self):
        """Prywatny bucket daje adres podpisany."""
        url = object_url(DOCUMENTS, "certificates/abc.pdf")

        assert "certificates/abc.pdf" in url
        assert "X-Amz-Signature" in url

    def test_signed_url_has_expiry(self):
        """Adres podpisany ma czas ważności."""
        url = object_url(DOCUMENTS, "certificates/abc.pdf", expires_in=60)

        assert "X-Amz-Expires=60" in url

    def test_key_does_not_contain_host(self):
        """Klucz jest tym, co trzyma model — bez hosta i bez bucketa."""
        key = "certificates/abc.pdf"
        url = object_url(DOCUMENTS, key)

        assert url.count(key) == 1


@pytest.mark.django_db
@pytest.mark.s3
class TestSyncBuckets:
    """Bootstrap zakłada buckety i nakłada polityki — i niczego nie kasuje."""

    def test_creates_all_three(self):
        """Bootstrap zakłada wszystkie trzy buckety."""
        from core.storage.bucket_manager import S3BucketManager

        manager = S3BucketManager()
        for bucket in ALL_BUCKETS:
            if manager.bucket_exists(bucket.name):
                manager.client.delete_bucket(Bucket=bucket.name)

        result = sync_buckets()

        assert result.success
        assert sorted(result.created) == sorted(bucket.name for bucket in ALL_BUCKETS)

    def test_second_run_creates_nothing(self):
        """Drugi przebieg niczego nie zakłada."""
        sync_buckets()

        result = sync_buckets()

        assert result.success
        assert result.created == []
        assert sorted(result.updated) == sorted(bucket.name for bucket in ALL_BUCKETS)

    def test_does_not_delete_unlisted_bucket(self):
        """Bootstrap przy starcie kontenera nie jest miejscem na kasowanie
        magazynu — wcześniejsza wersja usuwała wszystko spoza listy."""
        from core.storage.bucket_manager import S3BucketManager

        manager = S3BucketManager()
        manager.ensure_bucket("obcy-bucket")

        sync_buckets()

        assert manager.bucket_exists("obcy-bucket")


class TestPublicUrlBuilding:
    """Publiczny adres dla path/virtual i S3_PUBLIC_BASE_URL z prefiksem."""

    def test_path_style_includes_bucket(self, settings):
        """Styl path dokleja bucket do domeny."""
        from core.storage.storages import ProductStorage

        settings.AWS_S3_ADDRESSING_STYLE = "path"
        settings.AWS_S3_CUSTOM_DOMAIN = "cdn.example.com"
        settings.AWS_S3_URL_PROTOCOL = "https:"
        settings.S3_PUBLIC_BASE_URL = ""

        url = ProductStorage().url("galeria/zdjecie.webp")

        assert url == "https://cdn.example.com/products/galeria/zdjecie.webp"

    def test_virtual_style_uses_subdomain(self, settings):
        """Styl virtual wstawia bucket jako subdomenę."""
        from core.storage.storages import ProductStorage

        settings.AWS_S3_ADDRESSING_STYLE = "virtual"
        settings.AWS_S3_CUSTOM_DOMAIN = "cdn.example.com"
        settings.AWS_S3_URL_PROTOCOL = "https:"
        settings.S3_PUBLIC_BASE_URL = ""

        url = ProductStorage().url("galeria/zdjecie.webp")

        assert url == "https://products.cdn.example.com/galeria/zdjecie.webp"

    def test_public_base_url_with_prefix_wins(self, settings):
        """S3_PUBLIC_BASE_URL z prefiksem jest bazą adresu."""
        from core.storage.storages import ProductStorage

        settings.AWS_S3_ADDRESSING_STYLE = "path"
        settings.AWS_S3_CUSTOM_DOMAIN = "cdn.example.com"
        settings.AWS_S3_URL_PROTOCOL = "https:"
        settings.S3_PUBLIC_BASE_URL = "https://sklep.example.com/storage/"

        url = ProductStorage().url("galeria/zdjecie.webp")

        assert url == "https://sklep.example.com/storage/products/galeria/zdjecie.webp"

    def test_signed_url_has_no_path_prefix(self, settings):
        """Podpisany adres nie zawiera prefiksu ścieżki z S3_PUBLIC_BASE_URL."""
        from core.storage.urls import object_url

        settings.S3_PUBLIC_BASE_URL = "https://sklep.example.com/storage"

        url = object_url(DOCUMENTS, "certificates/abc.pdf")

        assert "X-Amz-Signature" in url
        assert "/storage" not in url


class TestS3ProviderNeutralSettings:
    """Flaga USE_S3 i czytelny błąd startu bez credentiali."""

    def test_use_aws_is_gone_from_settings_source(self):
        """W module ustawień nie ma już USE_AWS."""
        source = (CORE_DIR / "settings" / "components" / "storage.py").read_text(
            encoding="utf-8"
        )

        assert "USE_AWS" not in source

    def test_use_s3_flag_in_settings_source(self):
        """Moduł ustawień zna już tylko flagę USE_S3."""
        source = (CORE_DIR / "settings" / "components" / "storage.py").read_text(
            encoding="utf-8"
        )

        assert "USE_S3" in source

    def test_missing_credentials_fail_fast(self, monkeypatch):
        """Przy USE_S3=true brak credentiali zatrzymuje start."""
        import runpy

        monkeypatch.setenv("USE_S3", "true")
        monkeypatch.delenv("AWS_ACCESS_KEY_ID", raising=False)
        monkeypatch.delenv("AWS_SECRET_ACCESS_KEY", raising=False)
        storage_path = CORE_DIR / "settings" / "components" / "storage.py"

        with pytest.raises(Exception, match="AWS_ACCESS_KEY_ID"):
            runpy.run_path(str(storage_path), run_name="__test_s3_settings__")


class TestS3MarkerGuard:
    """Bezpiecznik z `tests/conftest.py` dla testów bez markera `s3`."""

    def test_s3_call_without_marker_fails_fast(self):
        """Wywołanie API S3 bez markera pada od razu z instrukcją, bez sieci."""
        from core.storage.bucket_manager import S3BucketManager

        with pytest.raises(RuntimeError, match="markera `s3`"):
            S3BucketManager().bucket_exists(PRODUCTS.name)
