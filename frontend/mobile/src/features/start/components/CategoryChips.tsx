import { useRef, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { useTranslations } from "use-intl";
import { routes } from "@core/navigation/routes";
import { withAlpha } from "@core/theme/dark-scope";
import { useThemeRoles } from "@core/theme/use-theme-roles";
import { useCatalogCategories } from "@features/catalog/hooks/use-catalog-categories";
import { getScrollEdges } from "../scroll-edges";

/** Wymiary z planszy w punktach (spec 498). */
const CHIP_SIZE = { width: 112, height: 48 };
const ARROW_SIZE = { width: 44, height: 48 };
const SKELETON_COUNT = 6;

/**
 * Poziomy rząd kategorii z najwyższego poziomu drzewa.
 *
 * Bez kategorii (błąd albo puste drzewo) sekcja znika, bo start ma działać
 * także bez API.
 */
export function CategoryChips() {
  const t = useTranslations("catalog.category");
  const tStart = useTranslations("home.start");
  const router = useRouter();
  const { data, isPending } = useCatalogCategories();
  const scrollRef = useRef<ScrollView>(null);
  const [offset, setOffset] = useState(0);
  const [viewport, setViewport] = useState(0);
  const [content, setContent] = useState(0);

  if (!isPending && !data?.length) return null;

  const edges = getScrollEdges({ offset, viewport, content });
  const scrollBy = (distance: number) =>
    scrollRef.current?.scrollTo({ x: Math.max(0, offset + distance) });

  return (
    <View className="gap-3">
      <Text
        accessibilityRole="header"
        className="px-6 text-xs uppercase tracking-widest text-muted-foreground"
      >
        {t("heading")}
      </Text>
      <View>
        <ScrollView
          ref={scrollRef}
          contentContainerClassName="gap-3 px-6"
          horizontal
          onContentSizeChange={(width) => setContent(width)}
          onLayout={({ nativeEvent }) => setViewport(nativeEvent.layout.width)}
          onScroll={({ nativeEvent }) => setOffset(nativeEvent.contentOffset.x)}
          scrollEventThrottle={32}
          showsHorizontalScrollIndicator={false}
        >
          {data
            ? data.map((category) => (
                <Pressable
                  key={category.id}
                  accessibilityRole="link"
                  className="items-center justify-center rounded-md border border-input px-2 active:border-muted-foreground"
                  onPress={() =>
                    router.push(routes.categoryProducts(category.slug))
                  }
                  style={CHIP_SIZE}
                >
                  <Text className="text-sm text-foreground" numberOfLines={1}>
                    {category.name}
                  </Text>
                </Pressable>
              ))
            : Array.from({ length: SKELETON_COUNT }, (_, index) => (
                <View
                  key={index}
                  className="rounded-md bg-muted"
                  style={CHIP_SIZE}
                  testID="category-chip-skeleton"
                />
              ))}
        </ScrollView>
        {edges.back ? (
          <ScrollArrow
            direction="back"
            label={tStart("scrollBack")}
            onPress={() => scrollBy(-viewport / 2)}
          />
        ) : null}
        {edges.forward ? (
          <ScrollArrow
            direction="forward"
            label={tStart("scrollForward")}
            onPress={() => scrollBy(viewport / 2)}
          />
        ) : null}
      </View>
    </View>
  );
}

/** Strzałka na krawędzi rzędu, z gradientem przykrywającym ucięty chip. */
function ScrollArrow({
  direction,
  label,
  onPress,
}: {
  direction: "back" | "forward";
  label: string;
  onPress: () => void;
}) {
  const roles = useThemeRoles();
  const isBack = direction === "back";

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      className={
        isBack
          ? "absolute left-0 top-0 items-center justify-center"
          : "absolute right-0 top-0 items-center justify-center"
      }
      onPress={onPress}
      style={{
        ...ARROW_SIZE,
        experimental_backgroundImage: [
          {
            type: "linear-gradient",
            direction: isBack ? "to left" : "to right",
            colorStops: [
              { color: withAlpha(roles.background, 0), positions: ["0%"] },
              { color: roles.background, positions: ["60%"] },
            ],
          },
        ],
      }}
    >
      <Ionicons
        color={roles.foreground}
        name={isBack ? "chevron-back" : "chevron-forward"}
        size={20}
      />
    </Pressable>
  );
}
