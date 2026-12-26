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
