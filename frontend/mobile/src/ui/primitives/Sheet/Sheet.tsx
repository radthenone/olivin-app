import { useState, type ReactNode } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  PanResponder,
  Pressable,
  View,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as DialogPrimitive from "@rn-primitives/dialog";
import { useThemeRoles } from "@core/theme/use-theme-roles";
import { shouldCloseSheet } from "./sheet-gesture";

/**
 * Arkusz wysuwany od dołu (spec `docs/design/365.md`), na prymitywie Dialog z RNR.
 *
 * Dlaczego istnieje:
 * Dialog jest wyśrodkowany, a arkusz trzyma się dolnej krawędzi, zajmuje maks.
 * 85% wysokości i zamyka się też gestem w dół. Treść renderuje się
 * w `PortalHost` z `app/_layout.tsx`.
 */
const Sheet = DialogPrimitive.Root;

interface SheetContentProps {
  /** Nadtytuł w nagłówku arkusza. */
  title: string;
  /** Etykieta dostępności przycisku zamknięcia. */
  closeLabel: string;
  children: ReactNode;
}

/**
 * Panel arkusza ze stałym nagłówkiem; treść montuje się przy każdym otwarciu.
 *
 * Args:
 *     title: Nadtytuł w nagłówku.
 *     closeLabel: Etykieta dostępności przycisku zamknięcia.
 *     children: Przewijana treść i stopka.
 */
function SheetContent(props: SheetContentProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="absolute inset-0 bg-background/70">
        <SheetPanel {...props} />
      </DialogPrimitive.Overlay>
    </DialogPrimitive.Portal>
  );
}

function SheetPanel({ title, closeLabel, children }: SheetContentProps) {
  const { onOpenChange } = DialogPrimitive.useRootContext();
  const roles = useThemeRoles();
  const [offsetY] = useState(() => new Animated.Value(0));
  const [pan] = useState(() => {
    const returnToTop = () =>
      Animated.spring(offsetY, { toValue: 0, useNativeDriver: true }).start();

    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, { dx, dy }) =>
        dy > 4 && dy > Math.abs(dx),
      onPanResponderMove: (_, { dy }) => offsetY.setValue(Math.max(0, dy)),
      onPanResponderRelease: (_, { dy, vy }) =>
        shouldCloseSheet(dy, vy) ? onOpenChange(false) : returnToTop(),
      onPanResponderTerminate: returnToTop,
    });
  });

  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={{ flex: 1, justifyContent: "flex-end" }}
    >
      <Animated.View
        style={{ maxHeight: "85%", transform: [{ translateY: offsetY }] }}
      >
        <DialogPrimitive.Content className="shrink rounded-t-xl border border-b-0 border-border bg-background shadow-lg">
          <View className="px-5 py-2" {...pan.panHandlers}>
            <View className="h-1 w-9 self-center rounded-full bg-border" />
            <View className="flex-row items-center justify-between">
              <DialogPrimitive.Title className="text-xs uppercase tracking-widest text-muted-foreground">
                {title}
              </DialogPrimitive.Title>
              <Pressable
                accessibilityLabel={closeLabel}
                accessibilityRole="button"
                className="size-11 items-center justify-center rounded-full border border-input"
                onPress={() => onOpenChange(false)}
              >
                <Ionicons color={roles.foreground} name="close" size={20} />
              </Pressable>
            </View>
          </View>
          {children}
        </DialogPrimitive.Content>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

export { Sheet, SheetContent };
