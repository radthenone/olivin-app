import type { PropsWithChildren, ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from "react-native";
import { cn } from "@core/styles/cn";
import { useThemeRoles } from "@core/theme/use-theme-roles";

type AuthShellProps = PropsWithChildren<{
  title: string;
  subtitle?: string;
  footer?: ReactNode;
  className?: string;
}>;

/**
 * Wspólny layout ekranów auth.
 *
 * Dlaczego istnieje:
 * login, rejestracja, MFA i reset hasła powinny mieć jeden rytm UI,
 * a różnice formularzy powinny mieszkać w samych ekranach.
 */
export function AuthShell({
  title,
  subtitle,
  footer,
  className,
  children,
}: AuthShellProps) {
  const roles = useThemeRoles();
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      className="flex-1 bg-background"
      style={{ backgroundColor: roles.background }}
    >
      <ScrollView
        contentContainerClassName="min-h-full justify-center px-5 py-10 web:mx-auto web:w-full web:max-w-md"
        style={{ backgroundColor: roles.background }}
        keyboardShouldPersistTaps="handled"
      >
        <View className={cn("gap-7", className)}>
          <View className="gap-2">
            <Text className="font-display text-3xl font-normal text-foreground">
              {title}
            </Text>
            {subtitle ? (
              <Text className="text-base leading-6 text-muted-foreground">
                {subtitle}
              </Text>
            ) : null}
          </View>

          <View className="gap-4">{children}</View>

          {footer ? <View className="gap-3">{footer}</View> : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
