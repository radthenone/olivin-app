import type { ReactNode } from "react";
import { Pressable, Text, type PressableProps } from "react-native";
import { Slot } from "@rn-primitives/slot";
import { cn } from "@core/styles/cn";
import {
  buttonTextVariants,
  buttonVariants,
  type ButtonVariantProps,
} from "./button.variants";

type ButtonProps = Omit<PressableProps, "children"> &
  ButtonVariantProps & {
    asChild?: boolean;
    children?: ReactNode;
    className?: string;
    textClassName?: string;
  };

/**
 * Przycisk w układzie React Native Reusables (ADR 0003): nazwy wariantów jak w shadcn/ui.
 *
 * Dlaczego istnieje:
 * ekrany nie składają stylu przycisków ręcznie. Z `asChild` wygląd przechodzi na
 * jedyne dziecko (np. link routera), które samo renderuje treść.
 *
 * Args:
 *     asChild: Gdy `true`, klasy i props trafiają w dziecko zamiast w `Pressable`.
 *     variant: Wariant wizualny (`default`, `destructive`, `outline`, `secondary`, `ghost`, `link`).
 *     size: Rozmiar (`default`, `sm`, `lg`, `icon`).
 *     textClassName: Dodatkowe klasy tekstu (tylko bez `asChild`).
 */
export function Button({
  asChild,
  className,
  textClassName,
  variant,
  size,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const containerClassName = cn(
    buttonVariants({ variant, size, disabled: Boolean(disabled) }),
    className,
  );

  if (asChild) {
    return (
      <Slot className={containerClassName} disabled={disabled} {...props}>
        {children}
      </Slot>
    );
  }

  return (
    <Pressable disabled={disabled} className={containerClassName} {...props}>
      <Text
        className={cn(buttonTextVariants({ variant, size }), textClassName)}
      >
        {children}
      </Text>
    </Pressable>
  );
}
