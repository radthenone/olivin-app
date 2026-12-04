import { cva, type VariantProps } from "class-variance-authority";

/**
 * Warianty przycisku w anatomii shadcn/ui (ADR 0003): te same nazwy co na webie.
 * Kolory wyłącznie z ról tokenów (`bg-primary`, `text-foreground`…), bez literałów.
 *
 * Dlaczego istnieje:
 * wygląd przycisków deklaruje się intencją (`variant`, `size`), a nie klasami na ekranach.
 */
export const buttonVariants = cva(
  "items-center justify-center rounded-md border",
  {
    variants: {
      variant: {
        default: "border-primary bg-primary active:bg-primary/90",
        destructive:
          "border-destructive bg-destructive active:bg-destructive/90",
        outline: "border-input bg-transparent active:border-muted-foreground",
        secondary: "border-transparent bg-secondary active:bg-secondary/80",
        ghost: "border-transparent bg-transparent active:bg-accent",
        link: "border-transparent bg-transparent",
      },
      size: {
        default: "h-12 px-4",
        sm: "h-10 px-3",
        lg: "h-14 px-6",
        icon: "size-11",
      },
      disabled: {
        true: "opacity-50",
        false: "opacity-100",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
      disabled: false,
    },
  },
);

/**
 * Warianty tekstu przycisku dopasowane do wariantu kontenera.
 */
export const buttonTextVariants = cva("font-medium", {
  variants: {
    variant: {
      default: "text-primary-foreground",
      destructive: "text-destructive-foreground",
      outline: "text-foreground",
      secondary: "text-secondary-foreground",
      ghost: "text-foreground",
      link: "text-primary underline",
    },
    size: {
      default: "text-base",
      sm: "text-sm",
      lg: "text-base",
      icon: "text-base",
    },
  },
  defaultVariants: {
    variant: "default",
    size: "default",
  },
});

export type ButtonVariantProps = VariantProps<typeof buttonVariants>;
