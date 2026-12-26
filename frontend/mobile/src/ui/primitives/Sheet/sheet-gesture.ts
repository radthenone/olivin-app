import type { PanResponderCallbacks } from "react-native";

/** Przesunięcie w punktach, po którym puszczony arkusz się zamyka. */
const CLOSE_DISTANCE = 80;

/** Prędkość gestu (pt/ms), która zamyka arkusz mimo krótkiego przesunięcia. */
const CLOSE_VELOCITY = 0.5;

/**
 * Rozstrzyga, czy puszczenie arkusza po geście w dół go zamyka.
 *
 * Args:
 *     distance: Przesunięcie w dół w punktach.
 *     velocity: Prędkość w dół w pt/ms.
 *
 * Returns:
 *     `true`, gdy arkusz ma się zamknąć, `false`, gdy wraca na miejsce.
 */
export function shouldCloseSheet(distance: number, velocity: number): boolean {
  return (
    distance > CLOSE_DISTANCE || (distance > 0 && velocity > CLOSE_VELOCITY)
  );
}

interface SheetDragHandlers {
  /** Przesuwa arkusz za palcem; wartość nigdy nie jest ujemna. */
  onDrag: (distance: number) => void;
  onClose: () => void;
  /** Wraca na miejsce po zbyt krótkim albo przerwanym geście. */
  onReturn: () => void;
}

/**
 * Reguły gestu w dół na nagłówku arkusza.
 *
 * Nagłówek zgłasza się już na starcie dotyku: `Dialog.Content` też to robi,
 * a wtedy sam ruch nie przeszedłby już do nagłówka. Przycisk zamknięcia leży
 * głębiej, więc nadal dostaje dotyk pierwszy.
 *
 * Args:
 *     handlers: Reakcje arkusza na gest.
 *
 * Returns:
 *     Konfiguracja dla `PanResponder.create`.
 */
export function createSheetDragCallbacks({
  onDrag,
  onClose,
  onReturn,
}: SheetDragHandlers) {
  return {
    onStartShouldSetPanResponder: () => true,
    onPanResponderMove: (_, { dy }) => onDrag(Math.max(0, dy)),
    onPanResponderRelease: (_, { dy, vy }) =>
      shouldCloseSheet(dy, vy) ? onClose() : onReturn(),
    onPanResponderTerminate: onReturn,
  } satisfies PanResponderCallbacks;
}
