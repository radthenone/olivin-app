"""API ulubionych: lista, dodanie/usunięcie idempotentne, scalenie listy gościa (#200).

Asercje idą po `response.json()`, nie po `response.data` (patrz
`tests/products/test_views.py`): renderer zamienia klucze na camelCase
dopiero przy renderowaniu.
"""

from __future__ import annotations

from typing import Any

import pytest
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from apps.accounts.models import CustomUser
from apps.favorites.models import Favorite
from datetime import date
from decimal import Decimal

from apps.products.models import ExchangeRate, ImageStatus, ProductImage, ProductStatus
from tests.factories.favorites import FavoriteFactory
from tests.factories.products import (
    ProductFactory,
    ProductVariantFactory,
    PublishedProductFactory,
)

FAVORITES_URL = reverse("favorite-list")
FAVORITES_MERGE_URL = reverse("favorite-merge")


def _favorite_detail_url(product_slug: str | None) -> str:
    return reverse("favorite-detail", args=[product_slug])


@pytest.mark.django_db
class TestFavoriteListApi:
    """Lista ulubionych klienta."""

    def test_requires_authentication(self, api_client: APIClient):
        """Lista ulubionych wymaga zalogowania."""
        response: Any = api_client.get(FAVORITES_URL)
        assert response.status_code in [
            status.HTTP_401_UNAUTHORIZED,
            status.HTTP_403_FORBIDDEN,
        ]

    def test_lists_only_published_products(
        self, authenticated_client: APIClient, user: CustomUser
    ):
        """Lista pokazuje tylko produkty opublikowane."""
        published = PublishedProductFactory()
        FavoriteFactory(user=user, product=published)
        FavoriteFactory(user=user, product=ProductFactory())  # szkic — poza listą

        response: Any = authenticated_client.get(FAVORITES_URL)

        assert response.status_code == status.HTTP_200_OK
        payload = response.json()["results"]
        assert [item["product"]["slug"] for item in payload] == [published.slug]


@pytest.mark.django_db
class TestFavoriteCreateApi:
    """Dodanie do ulubionych jest idempotentne."""

    def test_creates_favorite(self, authenticated_client: APIClient, user: CustomUser):
        """POST zakłada wpis ulubionych."""
        product = PublishedProductFactory()

        response: Any = authenticated_client.post(
            FAVORITES_URL, {"product": product.slug}, format="json"
        )

        assert response.status_code == status.HTTP_201_CREATED
        assert Favorite.objects.filter(user=user, product=product).exists()

    def test_repeating_create_does_not_duplicate(
        self, authenticated_client: APIClient, user: CustomUser
    ):
        """Powtórny POST nie dubluje wpisu."""
        product = PublishedProductFactory()
        authenticated_client.post(
            FAVORITES_URL, {"product": product.slug}, format="json"
        )

        response: Any = authenticated_client.post(
            FAVORITES_URL, {"product": product.slug}, format="json"
        )

        assert response.status_code == status.HTTP_201_CREATED
        assert Favorite.objects.filter(user=user, product=product).count() == 1

    def test_rejects_unpublished_product(self, authenticated_client: APIClient):
        """Produkt nieopublikowany jest odrzucany."""
        draft = ProductFactory()

        response: Any = authenticated_client.post(
            FAVORITES_URL, {"product": draft.slug}, format="json"
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST


@pytest.mark.django_db
class TestFavoriteDestroyApi:
    """Usunięcie z ulubionych jest idempotentne."""

    def test_removes_own_favorite(
        self, authenticated_client: APIClient, user: CustomUser
    ):
        """DELETE usuwa własny wpis."""
        favorite = FavoriteFactory(user=user)

        response: Any = authenticated_client.delete(
            _favorite_detail_url(favorite.product.slug)
        )

        assert response.status_code == status.HTTP_204_NO_CONTENT
        assert not Favorite.objects.filter(pk=favorite.pk).exists()

    def test_removing_missing_favorite_returns_204(
        self, authenticated_client: APIClient
    ):
        """Usunięcie nieistniejącego wpisu daje 204."""
        product = PublishedProductFactory()

        response: Any = authenticated_client.delete(_favorite_detail_url(product.slug))

        assert response.status_code == status.HTTP_204_NO_CONTENT

    def test_cannot_remove_other_customers_favorite(
        self, authenticated_client: APIClient
    ):
        """Klient nie usunie cudzego wpisu."""
        favorite = FavoriteFactory()

        response: Any = authenticated_client.delete(
            _favorite_detail_url(favorite.product.slug)
        )

        assert response.status_code == status.HTTP_204_NO_CONTENT
        assert Favorite.objects.filter(pk=favorite.pk).exists()  # cudzy wpis przeżył


@pytest.mark.django_db
class TestFavoriteMergeApi:
    """Scalenie listy gościa z listą konta po zalogowaniu."""

    def test_merges_guest_products_into_account_list(
        self, authenticated_client: APIClient, user: CustomUser
    ):
        """Produkty gościa trafiają na listę konta."""
        existing = PublishedProductFactory()
        FavoriteFactory(user=user, product=existing)
        guest_product = PublishedProductFactory()

        response: Any = authenticated_client.post(
            FAVORITES_MERGE_URL,
            {"products": [guest_product.slug, existing.slug]},
            format="json",
        )

        assert response.status_code == status.HTTP_200_OK
        slugs = {item["product"]["slug"] for item in response.json()}
        assert slugs == {existing.slug, guest_product.slug}

    def test_skips_nonexistent_and_unpublished_slugs(
        self, authenticated_client: APIClient
    ):
        # Produkt cofnięty do szkicu — slug zamrożony z czasu publikacji,
        # ale sam już nie jest widoczny w sklepie.
        """Nieistniejące i nieopublikowane slugi są pomijane."""
        unpublished = PublishedProductFactory()
        unpublished.status = ProductStatus.DRAFT
        unpublished.save()

        response: Any = authenticated_client.post(
            FAVORITES_MERGE_URL,
            {"products": [unpublished.slug, "brak-takiego"]},
            format="json",
        )

        assert response.status_code == status.HTTP_200_OK
        assert response.json() == []

    def test_rejects_oversized_merge_list(self, authenticated_client: APIClient):
        """Zbyt długa lista do scalenia jest odrzucana."""
        oversized = [f"produkt-{index}" for index in range(501)]

        response: Any = authenticated_client.post(
            FAVORITES_MERGE_URL, {"products": oversized}, format="json"
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST


@pytest.mark.django_db
class TestFavoriteProductCardApi:
    """Dane karty produktu na liście ulubionych (#565)."""

    def test_list_includes_cheapest_variant_images_and_variant_count(
        self, authenticated_client: APIClient, user: CustomUser
    ):
        """Lista zwraca cheapestVariant (effective_price, zdjęcia) i variantCount."""
        product = PublishedProductFactory()
        expensive = ProductVariantFactory(product=product, sku="FAV-EXP", price=50000)
        cheapest = ProductVariantFactory(
            product=product, sku="FAV-CHEAP", price=40000, manual_price=19900
        )
        ready_img = ProductImage.objects.create(
            product=product,
            variant=cheapest,
            is_primary=True,
            renditions={"400": "products/p1/400.webp"},
        )
        ProductImage.objects.filter(pk=ready_img.pk).update(status=ImageStatus.READY)
        ProductImage.objects.create(
            product=product,
            variant=cheapest,
            is_primary=False,
            status=ImageStatus.PROCESSING,
            renditions={"400": "products/p1/proc.webp"},
        )
        FavoriteFactory(user=user, product=product)

        response: Any = authenticated_client.get(FAVORITES_URL)

        assert response.status_code == status.HTTP_200_OK
        card = response.json()["results"][0]["product"]
        assert card["variantCount"] == 2
        assert card["cheapestVariant"]["id"] == str(cheapest.id)
        assert card["cheapestVariant"]["id"] != str(expensive.id)
        assert card["cheapestVariant"]["price"] == {"amount": 19900, "currency": "PLN"}
        assert len(card["cheapestVariant"]["images"]) == 1
        assert card["cheapestVariant"]["images"][0]["isPrimary"] is True

    def test_list_respects_currency_parameter(
        self, authenticated_client: APIClient, user: CustomUser
    ):
        """Parametr `?currency=EUR` przelicza cenę najtańszego wariantu."""
        ExchangeRate.objects.create(
            currency="EUR",
            rate=Decimal("4.000000"),
            effective_on=date(2026, 9, 1),
            source="test",
        )
        product = PublishedProductFactory()
        ProductVariantFactory(product=product, sku="FAV-EUR", price=10001)
        FavoriteFactory(user=user, product=product)

        response: Any = authenticated_client.get(FAVORITES_URL, {"currency": "EUR"})

        assert response.status_code == status.HTTP_200_OK
        price = response.json()["results"][0]["product"]["cheapestVariant"]["price"]
        assert price == {"amount": 2550, "currency": "EUR"}

    def test_invalid_currency_returns_400(
        self, authenticated_client: APIClient, user: CustomUser
    ):
        """Nieznana waluta kończy się błędem 400."""
        response: Any = authenticated_client.get(FAVORITES_URL, {"currency": "USD"})
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_create_and_merge_return_card_fields_in_requested_currency(
        self, authenticated_client: APIClient, user: CustomUser
    ):
        """POST i merge też zwracają cheapestVariant i variantCount."""
        ExchangeRate.objects.create(
            currency="EUR",
            rate=Decimal("4.000000"),
            effective_on=date(2026, 9, 1),
            source="test",
        )
        product = PublishedProductFactory()
        ProductVariantFactory(product=product, sku="FAV-MER", price=20000)

        create_resp: Any = authenticated_client.post(
            f"{FAVORITES_URL}?currency=EUR",
            {"product": product.slug},
            format="json",
        )
        assert create_resp.status_code == status.HTTP_201_CREATED
        assert create_resp.json()["product"]["variantCount"] == 1
        assert create_resp.json()["product"]["cheapestVariant"]["price"] == {
            "amount": 5000,
            "currency": "EUR",
        }

        merge_resp: Any = authenticated_client.post(
            f"{FAVORITES_MERGE_URL}?currency=EUR",
            {"products": [product.slug]},
            format="json",
        )
        assert merge_resp.status_code == status.HTTP_200_OK
        assert merge_resp.json()[0]["product"]["variantCount"] == 1
        assert merge_resp.json()[0]["product"]["cheapestVariant"]["price"] == {
            "amount": 5000,
            "currency": "EUR",
        }

    def test_list_query_budget_does_not_grow_with_favorites(
        self,
        authenticated_client: APIClient,
        user: CustomUser,
        django_assert_max_num_queries,
    ):
        """Liczba zapytań listy ulubionych jest stała względem liczby produktów."""
        for index in range(6):
            product = PublishedProductFactory()
            variant = ProductVariantFactory(
                product=product, sku=f"FAV-Q-{index}", price=10000 + index * 100
            )
            ProductVariantFactory(
                product=product, sku=f"FAV-Q2-{index}", price=20000 + index * 100
            )
            img = ProductImage.objects.create(
                product=product,
                variant=variant,
                is_primary=True,
                renditions={"400": f"products/{index}/400.webp"},
            )
            ProductImage.objects.filter(pk=img.pk).update(status=ImageStatus.READY)
            FavoriteFactory(user=user, product=product)

        with django_assert_max_num_queries(10):
            response: Any = authenticated_client.get(FAVORITES_URL)

        assert response.status_code == status.HTTP_200_OK
        assert len(response.json()["results"]) == 6

    def test_create_returns_cheapest_variant_even_when_not_first_by_sku(
        self,
        authenticated_client: APIClient,
        user: CustomUser,
        django_assert_max_num_queries,
    ):
        """POST zwraca najtańszy wariant nawet gdy inny jest pierwszy po SKU."""
        product = PublishedProductFactory()
        ProductVariantFactory(product=product, sku="A-EXPENSIVE", price=50000)
        cheapest = ProductVariantFactory(product=product, sku="B-CHEAPEST", price=20000)

        with django_assert_max_num_queries(12):
            response: Any = authenticated_client.post(
                FAVORITES_URL, {"product": product.slug}, format="json"
            )

        assert response.status_code == status.HTTP_201_CREATED
        card = response.json()["product"]
        assert card["variantCount"] == 2
        assert card["cheapestVariant"]["id"] == str(cheapest.id)

    def test_create_with_invalid_currency_does_not_persist_favorite(
        self, authenticated_client: APIClient, user: CustomUser
    ):
        """Błędna waluta przy POST zwraca 400 i nie zapisuje ulubionego w bazie."""
        product = PublishedProductFactory()

        response: Any = authenticated_client.post(
            f"{FAVORITES_URL}?currency=USD",
            {"product": product.slug},
            format="json",
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert not Favorite.objects.filter(user=user, product=product).exists()
