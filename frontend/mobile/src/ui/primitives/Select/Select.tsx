import * as SelectPrimitive from "@rn-primitives/select";
import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@core/styles/cn";

/**
 * Select w układzie React Native Reusables (ADR 0003), kolory wyłącznie z ról tokenów.
 *
 * Wartość to obiekt `{ value, label }` (kontrakt `@rn-primitives/select`), a nie gołe `string`.
 * Lista renderuje się w `PortalHost` z `app/_layout.tsx`. Poza fundamentem zostają
 * znacznik wybranej pozycji (`ItemIndicator`) i etykiety grup.
 */
const Select = SelectPrimitive.Root;
const SelectGroup = SelectPrimitive.Group;

/**
 * Tekst wybranej pozycji albo `placeholder`.
 *
 * Args:
 *     className: Dodatkowe klasy tekstu.
 */
function SelectValue({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof SelectPrimitive.Value> & {
  className?: string;
}) {
  return (
    <SelectPrimitive.Value
      className={cn("text-base text-foreground", className)}
      {...props}
    />
  );
}

/**
 * Pole wyboru w stylu pola formularza: wysokość `h-12`, ramka `input`, tło `background` 40 %.
 *
 * Args:
 *     className: Dodatkowe klasy pola.
 */
function SelectTrigger({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger> & {
  className?: string;
}) {
  return (
    <SelectPrimitive.Trigger
      className={cn(
        "h-12 flex-row items-center justify-between rounded-md border border-input bg-background/40 px-3.5",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Lista pozycji nad treścią, z nakładką zamykającą po dotyku poza listą.
 *
 * Args:
 *     className: Dodatkowe klasy listy.
 *     children: Pozycje `SelectItem` i grupy.
 */
function SelectContent({
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<typeof SelectPrimitive.Content> & {
  className?: string;
}) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Overlay className="absolute inset-0">
        <SelectPrimitive.Content
          className={cn(
            "rounded-md border border-border bg-popover p-1 shadow-md",
            className,
          )}
          {...props}
        >
          <SelectPrimitive.Viewport>{children}</SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Overlay>
    </SelectPrimitive.Portal>
  );
}

/**
 * Pojedyncza pozycja listy: etykieta z `label`, podświetlenie `accent` po dotyku.
 *
 * Args:
 *     className: Dodatkowe klasy pozycji.
 */
function SelectItem({
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof SelectPrimitive.Item>, "children"> & {
  className?: string;
}) {
  return (
    <SelectPrimitive.Item
      className={cn(
        "flex-row items-center rounded-sm px-2 py-2.5 active:bg-accent",
        className,
      )}
      {...props}
    >
      <SelectPrimitive.ItemText className="text-base text-foreground" />
    </SelectPrimitive.Item>
  );
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
};
