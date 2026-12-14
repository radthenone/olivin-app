from __future__ import annotations

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.favorites.models import Favorite
from apps.products.models import Product
from apps.products.serializers import (
    ProductVariantSerializer,
    cheapest_variant_data,
    variant_count_for,
)
from apps.translations.serializers import TranslatedCharField


class FavoriteProductSerializer(serializers.ModelSerializer):
    """Produkt w kontekście listy ulubionych — tylko tyle, ile pokazuje karta."""

    name = TranslatedCharField()
    slug = serializers.CharField(read_only=True)
    cheapest_variant = serializers.SerializerMethodField()
    variant_count = serializers.SerializerMethodField(
        help_text="Liczba wariantów produktu dostępnych do kupienia."
    )

    class Meta:
        model = Product
        fields = ["id", "name", "slug", "cheapest_variant", "variant_count"]
        read_only_fields = fields

    @extend_schema_field(ProductVariantSerializer(allow_null=True))
    def get_cheapest_variant(self, obj: Product) -> dict | None:
        return cheapest_variant_data(obj, self.context)

    @extend_schema_field(serializers.IntegerField())
    def get_variant_count(self, obj: Product) -> int:
        return variant_count_for(obj)


class FavoriteSerializer(serializers.ModelSerializer):
    """Wpis ulubionych: produkt i data dodania."""

    product = FavoriteProductSerializer(read_only=True)

    class Meta:
        model = Favorite
        fields = ["id", "product", "created_at"]
        read_only_fields = fields


class FavoriteWriteSerializer(serializers.Serializer):
    """Wejście do dodania produktu do ulubionych."""

    product = serializers.SlugRelatedField(
        slug_field="slug", queryset=Product.objects.published()
    )


MERGE_PRODUCTS_MAX_LENGTH = 500


class FavoriteMergeSerializer(serializers.Serializer):
    """Wejście do scalenia listy gościa: identyfikatory (slugi) produktów.

    Limit długości listy — bez niego zapytanie `IN (...)` i `bulk_create`
    rosłyby bez ograniczenia wraz z tym, co przyśle klient (DoS).
    """

    products = serializers.ListField(
        child=serializers.SlugField(),
        allow_empty=True,
        default=list,
        max_length=MERGE_PRODUCTS_MAX_LENGTH,
    )
