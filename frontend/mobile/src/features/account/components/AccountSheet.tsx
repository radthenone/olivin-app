import { Pressable, ScrollView, Text, View } from "react-native";
import { useRouter, type Href } from "expo-router";
import { useTranslations } from "use-intl";
import { useAuthContext } from "@core/auth/auth.provider";
import { routes } from "@core/navigation/routes";
import { openFromSheet } from "@core/navigation/sheet-options";
import { useDevicePreferencesStore } from "@core/preferences/device-preferences.store";
import { cn } from "@core/styles/cn";
import { SheetHeader, SheetItem } from "@ui/layout/SheetHeader";
import {
  buttonTextVariants,
  buttonVariants,
} from "@ui/primitives/Button/button.variants";

/** Wysokość opcji segmentu w punktach (spec 498). */
const SEGMENT_HEIGHT = { minHeight: 44 };

/**
 * Arkusz konta (#498): logowanie dla gościa albo skróty konta, a pod nimi
 * motyw i język urządzenia.
 */
export function AccountSheet() {
  const t = useTranslations("account.sheet");
  const { isAuthenticated } = useAuthContext();

  return (
    <View className="flex-1 bg-background">
      <SheetHeader title={t("heading")} />
      <ScrollView contentContainerClassName="gap-5 px-5 pb-7">
        {isAuthenticated ? <AccountLinks /> : <GuestActions />}
        <View className="border-t border-border" />
        <PreferenceSettings />
        {isAuthenticated ? <LogoutButton /> : null}
      </ScrollView>
    </View>
  );
}

/** Zachęta do logowania i dwa przyciski dla niezalogowanego. */
function GuestActions() {
  const t = useTranslations("account.sheet");
  const tAuth = useTranslations("auth.header");
  const router = useRouter();

  return (
    <View className="gap-5">
      <View className="gap-2">
        <Text className="font-display text-2xl italic text-foreground">
          {t("welcome")}
        </Text>
        <Text className="text-sm text-muted-foreground">
          {t("welcomeDescription")}
        </Text>
      </View>
      <View className="flex-row gap-3">
        <SheetButton
          label={tAuth("login")}
          onPress={() => openFromSheet(router, routes.login)}
          variant="default"
        />
        <SheetButton
          label={t("register")}
          onPress={() => openFromSheet(router, routes.register)}
          variant="outline"
        />
      </View>
    </View>
  );
}

/** Kto jest zalogowany i wejścia do ekranów konta. */
function AccountLinks() {
  const t = useTranslations("account.sheet");
  const tAuth = useTranslations("auth.header");
  const tCart = useTranslations("cart");
  const tFavorites = useTranslations("favorites");
  const router = useRouter();
  const { user } = useAuthContext();

  const links: { label: string; href: Href }[] = [
    { label: t("profile"), href: routes.profile },
    { label: t("settings"), href: routes.accountSettings },
    { label: tCart("eyebrow"), href: routes.cart },
    { label: tFavorites("eyebrow"), href: routes.favorites },
    { label: t("orders"), href: routes.orders },
  ];

  return (
    <View className="gap-2">
      {user ? (
        <Text className="text-sm text-muted-foreground">
          {tAuth("signedInAs", { name: user.display })}
        </Text>
      ) : null}
      <View className="-mx-3">
        {links.map(({ label, href }) => (
          <SheetItem
            key={label}
            label={label}
            onPress={() => openFromSheet(router, href)}
          />
        ))}
      </View>
    </View>
  );
}

/** Motyw i język; oba działają od razu i zostają na urządzeniu. */
function PreferenceSettings() {
  const t = useTranslations("account.sheet");
  const { theme, localeChoice, setTheme, setLocaleChoice } =
    useDevicePreferencesStore();

  return (
    <>
      <Segment
        label={t("theme.label")}
        onChange={(value) => void setTheme(value)}
        options={[
          { value: "dark", label: t("theme.dark") },
          { value: "light", label: t("theme.light") },
        ]}
        value={theme}
      />
      <Segment
        label={t("language.label")}
        onChange={(value) => void setLocaleChoice(value)}
        options={[
          { value: null, label: t("language.device") },
          { value: "pl", label: t("language.pl") },
          { value: "en", label: t("language.en") },
        ]}
        value={localeChoice}
      />
    </>
  );
}

function LogoutButton() {
  const t = useTranslations("auth.header");
  const { logout } = useAuthContext();

  return (
    <View className="flex-row">
      <SheetButton
        disabled={logout.isPending}
        label={logout.isPending ? t("loggingOut") : t("logout")}
        onPress={() => logout.mutate()}
        variant="outline"
      />
    </View>
  );
}

interface SheetButtonProps {
  label: string;
  onPress: () => void;
  variant: "default" | "outline";
  disabled?: boolean;
}

/** Przycisk zajmujący równą część wiersza, w wariantach `Button`. */
function SheetButton({
  label,
  onPress,
  variant,
  disabled = false,
}: SheetButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      className={cn(
        buttonVariants({ variant, disabled }),
        "flex-1",
        variant === "default" && "active:bg-primary-hover",
      )}
      disabled={disabled}
      onPress={onPress}
    >
      <Text className={buttonTextVariants({ variant })}>{label}</Text>
    </Pressable>
  );
}

interface SegmentProps<T> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

/** Segment opcji, z których dokładnie jedna jest aktywna. */
function Segment<T extends string | null>({
  label,
  value,
  options,
  onChange,
}: SegmentProps<T>) {
  return (
    <View className="gap-2">
      <Text className="text-sm text-muted-foreground">{label}</Text>
      <View
        accessibilityLabel={label}
        accessibilityRole="radiogroup"
        className="flex-row overflow-hidden rounded-md border border-input"
      >
        {options.map((option) => {
          const isActive = option.value === value;
          return (
            <Pressable
              key={option.label}
              accessibilityRole="radio"
              aria-checked={isActive}
              className={cn(
                "flex-1 items-center justify-center px-2",
                isActive && "bg-primary",
              )}
              onPress={() => onChange(option.value)}
              style={SEGMENT_HEIGHT}
            >
              <Text
                className={cn(
                  "text-center text-sm",
                  isActive ? "text-primary-foreground" : "text-foreground",
                )}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
