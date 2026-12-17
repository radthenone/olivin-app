import type { ReactNode } from "react";
import { Pressable, Text } from "react-native";
import { cn } from "@core/styles/cn";
import {
  buttonTextVariants,
  buttonVariants,
  type ButtonVariantProps,
} from "@ui/primitives/Button/button.variants";

export interface CartButtonProps {
  children: ReactNode;
  className?: string;
  disabled?: boolean;
  onPress?: () => void;
  textClassName?: string;
  variant?: NonNullable<ButtonVariantProps["variant"]>;
}

/**
 * Przycisk ekranu koszyka w wariantach `Button` (ADR 0003).
 *
 * Dlaczego istnieje:
 * `@ui/primitives/Button` ciągnie `@rn-primitives/slot`, którego JSX nie przechodzi
 * przez runner testów w izolacji. Wygląd bierze się z tych samych wariantów
 * (`button.variants`), więc przycisk koszyka nie różni się od pozostałych.
 *
 * Args:
 *     children: Etykieta przycisku.
 *     className: Dodatkowe klasy kontenera (np. wysokość).
 *     disabled: Czy przycisk jest nieaktywny.
 *     onPress: Obsługa naciśnięcia.
 *     textClassName: Dodatkowe klasy etykiety.
 *     variant: Wariant wizualny (`default`, `outline`, …).
 */
export function CartButton({
  children,
  className,
  disabled = false,
  onPress,
  textClassName,
  variant = "default",
}: CartButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      className={cn(buttonVariants({ variant, disabled }), className)}
      disabled={disabled}
      onPress={onPress}
    >
      <Text className={cn(buttonTextVariants({ variant }), textClassName)}>
        {children}
      </Text>
    </Pressable>
  );
}
