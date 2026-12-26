/** Pomiar poziomego przewijania w punktach. */
export interface ScrollMetrics {
  offset: number;
  viewport: number;
  content: number;
}

/**
 * Sprawdza, w którą stronę da się jeszcze przewinąć rząd.
 *
 * Args:
 *     metrics: Przesunięcie, szerokość widoku i szerokość treści.
 *
 * Returns:
 *     Flagi `back` i `forward`; 1 pt tolerancji na zaokrąglenia układu.
 */
export function getScrollEdges({ offset, viewport, content }: ScrollMetrics) {
  return {
    back: offset > 1,
    forward: viewport > 0 && offset + viewport < content - 1,
  };
}
