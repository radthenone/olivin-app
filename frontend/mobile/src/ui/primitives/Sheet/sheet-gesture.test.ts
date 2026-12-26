import { describe, expect, test } from "bun:test";
import type {
  GestureResponderEvent,
  PanResponderGestureState,
} from "react-native";
import { createSheetDragCallbacks, shouldCloseSheet } from "./sheet-gesture";

describe("sheet drag gesture", () => {
  test("closes after a long drag down or a quick flick", () => {
    expect(shouldCloseSheet(120, 0)).toBe(true);
    expect(shouldCloseSheet(20, 1)).toBe(true);
  });

  test("returns to place after a short slow drag or a drag up", () => {
    expect(shouldCloseSheet(40, 0.1)).toBe(false);
    expect(shouldCloseSheet(-60, 1)).toBe(false);
  });

  test("claims the touch on start and closes only after a drag down", () => {
    const calls: string[] = [];
    const drag = createSheetDragCallbacks({
      onDrag: (distance) => calls.push(`drag:${distance}`),
      onClose: () => calls.push("close"),
      onReturn: () => calls.push("return"),
    });
    const event = {} as GestureResponderEvent;
    const gesture = (dy: number, vy = 0) =>
      ({ dy, vy }) as PanResponderGestureState;

    // Dialog.Content przejmuje dotyk na starcie, więc nagłówek musi go ubiec.
    expect(drag.onStartShouldSetPanResponder()).toBe(true);
    drag.onPanResponderMove(event, gesture(-30));
    drag.onPanResponderMove(event, gesture(120));
    drag.onPanResponderRelease(event, gesture(120));
    drag.onPanResponderRelease(event, gesture(0));
    expect(calls).toEqual(["drag:0", "drag:120", "close", "return"]);
  });
});
