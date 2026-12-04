import * as DialogPrimitive from "@rn-primitives/dialog";
import type { ComponentPropsWithoutRef } from "react";
import { View, type ViewProps } from "react-native";
import { cn } from "@core/styles/cn";

/**
 * Dialog w układzie React Native Reusables (ADR 0003): nazwy i anatomia jak w shadcn/ui,
 * kolory wyłącznie z ról tokenów.
 *
 * Dlaczego istnieje:
 * modal z tytułem, opisem i akcjami składa się tak samo na każdym ekranie.
 * Treść renderuje się w `PortalHost` z `app/_layout.tsx`, więc host musi tam być.
 */
const Dialog = DialogPrimitive.Root;
const DialogTrigger = DialogPrimitive.Trigger;
const DialogClose = DialogPrimitive.Close;

/**
 * Okno dialogu nad nakładką z tła `background` (90 %). Zamknięcie: `DialogClose` albo dotyk poza oknem.
 *
 * Args:
 *     className: Dodatkowe klasy okna.
 */
function DialogContent({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & {
  className?: string;
}) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="absolute inset-0 items-center justify-center bg-background/90 p-5">
        <DialogPrimitive.Content
          className={cn(
            "w-full max-w-md gap-4 rounded-lg border border-border bg-card p-5",
            className,
          )}
          {...props}
        />
      </DialogPrimitive.Overlay>
    </DialogPrimitive.Portal>
  );
}

function DialogHeader({
  className,
  ...props
}: ViewProps & { className?: string }) {
  return <View className={cn("gap-1.5", className)} {...props} />;
}

function DialogFooter({
  className,
  ...props
}: ViewProps & { className?: string }) {
  return (
    <View className={cn("flex-row justify-end gap-2", className)} {...props} />
  );
}

function DialogTitle({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof DialogPrimitive.Title> & {
  className?: string;
}) {
  return (
    <DialogPrimitive.Title
      className={cn("text-lg font-semibold text-foreground", className)}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof DialogPrimitive.Description> & {
  className?: string;
}) {
  return (
    <DialogPrimitive.Description
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
};
