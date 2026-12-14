from __future__ import annotations

from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response

from apps.favorites.schema import favorite_schema
from apps.favorites.serializers import (
    FavoriteMergeSerializer,
    FavoriteSerializer,
    FavoriteWriteSerializer,
)
from apps.favorites.services import (
    add_favorite,
    favorites_for,
    merge_favorites,
    remove_favorite,
)
from apps.products.currency import QUERY_PARAM, requested_rate
from apps.products.models import ExchangeRate
from apps.products.pricing import active_metal_rates


@favorite_schema
class FavoriteViewSet(
    mixins.ListModelMixin,
    mixins.CreateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    """Ulubione produkty klienta (`CONTEXT.md`, Favorite).

    Actions:
    - list:    GET    /favorites/          — ulubione, produkty opublikowane
    - create:  POST   /favorites/          — dodanie (idempotentne)
    - destroy: DELETE /favorites/{slug}/   — usunięcie (idempotentne)
    - merge:   POST   /favorites/merge/    — scalenie listy gościa po logowaniu

    Tylko dla zalogowanego — gość trzyma listę wyłącznie u siebie w aplikacji.
    Adres detalu wskazuje produkt (`slug`), nie wpis ulubionych — klient zna
    slug produktu z karty, nie identyfikator wpisu. Nazwa parametru zostaje
    jednoczłonowa: `djangorestframework_camel_case` camelizuje nazwy
    parametrów w schemacie, nie sam adres URL — `product_slug` rozjeżdżałby
    się z wygenerowanym `productSlug` i wywracał walidację klienta Orval.
    """

    permission_classes = [IsAuthenticated]
    serializer_class = FavoriteSerializer
    lookup_field = "product__slug"
    lookup_url_kwarg = "slug"

    def get_queryset(self):
        return favorites_for(
            self.request.user,  # type: ignore[bad-argument-type]
            with_cost_components=self._exchange_rate() is not None,
        )

    def get_serializer_context(self) -> dict:
        context = super().get_serializer_context()
        rate = self._exchange_rate()
        if rate is not None:
            context["metal_rates"] = active_metal_rates()
        return {**context, "exchange_rate": rate}

    def _exchange_rate(self) -> ExchangeRate | None:
        """Kurs dla `?currency=EUR`; `None` dla cen w złotych (ADR 0019)."""
        if not hasattr(self, "_rate"):
            params = self.request.query_params  # type: ignore[missing-attribute]
            self._rate = requested_rate(params.get(QUERY_PARAM))
        return self._rate

    def create(self, request: Request, *args, **kwargs) -> Response:
        payload = FavoriteWriteSerializer(data=request.data)
        payload.is_valid(raise_exception=True)
        rate = self._exchange_rate()
        favorite = add_favorite(
            user=request.user, product=payload.validated_data["product"]
        )
        loaded = favorites_for(
            request.user,  # type: ignore[bad-argument-type]
            with_cost_components=rate is not None,
        ).get(pk=favorite.pk)
        return Response(
            FavoriteSerializer(loaded, context=self.get_serializer_context()).data,
            status=status.HTTP_201_CREATED,
        )

    def destroy(self, request: Request, *args, **kwargs) -> Response:
        """Usunięcie po slugu produktu — brak dopasowania to też 204 (idempotentne)."""
        remove_favorite(user=request.user, product_slug=kwargs["slug"])
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=False, methods=["post"])
    def merge(self, request: Request, *args, **kwargs) -> Response:
        """Lista identyfikatorów (slugów) produktów od gościa → suma z listą konta."""
        payload = FavoriteMergeSerializer(data=request.data)
        payload.is_valid(raise_exception=True)
        merged = merge_favorites(
            user=request.user,
            product_slugs=payload.validated_data["products"],
            with_cost_components=self._exchange_rate() is not None,
        )
        return Response(
            FavoriteSerializer(
                merged, many=True, context=self.get_serializer_context()
            ).data
        )
