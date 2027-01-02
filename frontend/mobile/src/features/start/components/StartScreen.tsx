import { Pressable, ScrollView, Text, View } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useTranslations } from "use-intl";
import { roles } from "@olivin/tokens";
import { routes } from "@core/navigation/routes";
import { darkScopeStyle, withAlpha } from "@core/theme/dark-scope";
import { IconButton } from "@ui/primitives/IconButton";
import goldLine from "@assets/brand/gold-line.webp";
import heroPortrait from "@assets/brand/hero-portrait-461.webp";
import wordmark from "@assets/brand/wordmark-on-dark.webp";
import { CategoryChips } from "./CategoryChips";

/** Wymiary z planszy w punktach (spec 498). */
const HERO_HEIGHT = 520;
const HERO_OVERLAP = 84;
const HERO_IMAGE = { width: "100%", height: HERO_HEIGHT } as const;
const HERO_CONTENT = { paddingTop: HERO_HEIGHT - HERO_OVERLAP };
const WORDMARK_SIZE = { width: 136, height: 58 };
const GOLD_LINE_SIZE = { width: 200, height: 20 };
const CTA_HEIGHT = { height: 52 };
const FLOATING_BUTTONS = { padding: 16, pointerEvents: "box-none" } as const;

const HERO_GRADIENT = {
  height: HERO_HEIGHT,
  experimental_backgroundImage: [
    {
      type: "linear-gradient" as const,
      direction: "to bottom",
      colorStops: [
        { color: withAlpha(roles.dark.background, 0), positions: ["45%"] },
        { color: withAlpha(roles.dark.background, 0.7), positions: ["75%"] },
        { color: roles.dark.background, positions: ["100%"] },
      ],
    },
  ],
};

/**
 * Ekran startowy (#498, `docs/design/498.md`): hero ze zdjęciem, wejście do
 * katalogu i rząd kategorii. Ten sam dla gościa i zalogowanego (ADR 0042).
 *
 * Sekcja hero razem z hasłem i CTA jest zawsze ciemna, tak jak na webie (#496).
 */
export function StartScreen() {
  const t = useTranslations("home");
  const tCategory = useTranslations("catalog.category");
  const tAccount = useTranslations("account.sheet");
  const router = useRouter();

  return (
    <View className="flex-1 bg-background">
      <ScrollView contentContainerClassName="gap-6 pb-7">
        <View style={darkScopeStyle}>
          <View className="bg-background pb-6">
            <View className="absolute inset-x-0 top-0">
              <Image
                accessibilityLabel={t("hero.imageAlt")}
                accessible
                contentFit="cover"
                contentPosition={{ left: "30%", top: 0 }}
                source={heroPortrait}
                style={HERO_IMAGE}
              />
              <View
                accessibilityElementsHidden
                className="absolute inset-x-0 top-0"
                importantForAccessibility="no-hide-descendants"
                style={HERO_GRADIENT}
              />
            </View>
            <View className="gap-6 px-6" style={HERO_CONTENT}>
              <View className="items-center">
                <Image
                  accessibilityLabel="Olivin"
                  accessibilityRole="image"
                  accessible
                  contentFit="contain"
                  source={wordmark}
                  style={WORDMARK_SIZE}
                />
              </View>
              <View
                accessibilityElementsHidden
                className="items-center"
                importantForAccessibility="no-hide-descendants"
              >
                <Image
                  contentFit="contain"
                  source={goldLine}
                  style={GOLD_LINE_SIZE}
                />
              </View>
              <Text
                accessibilityRole="header"
                className="text-center font-display text-3xl italic text-foreground"
              >
                {t.rich("hero.slogan", { br: () => "\n" })}
              </Text>
              <Pressable
                accessibilityRole="button"
                className="items-center justify-center rounded-md bg-primary active:bg-primary-hover"
                onPress={() => router.push(routes.products)}
                style={CTA_HEIGHT}
              >
                <Text className="text-base font-medium text-primary-foreground">
                  {t("start.cta")}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
        <CategoryChips />
      </ScrollView>
      <View
        className="pointer-events-box-none absolute inset-x-0 top-0"
        style={darkScopeStyle}
      >
        <View className="flex-row justify-between" style={FLOATING_BUTTONS}>
          <IconButton
            color={roles.dark.foreground}
            icon="menu"
            label={tCategory("openMenu")}
            onPress={() => router.push(routes.menu)}
          />
          <IconButton
            color={roles.dark.foreground}
            icon="person-outline"
            label={tAccount("heading")}
            onPress={() => router.push(routes.account)}
          />
        </View>
      </View>
    </View>
  );
}
