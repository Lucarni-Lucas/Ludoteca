/** Una caja en la pantalla, como la da `getBoundingClientRect`. */
export type ScreenBox = Readonly<{ top: number; left: number; width: number; height: number }>;

export type PopoverSize = Readonly<{ width: number; height: number }>;

export type ScreenSize = Readonly<{ width: number; height: number }>;

export type PopoverPlace = Readonly<{ top: number; left: number }>;

/** La distancia entre el ícono y la ventanita. */
export const POPOVER_GAP = 6;

/** Lo mínimo que la ventanita deja libre hasta el borde de la pantalla. */
export const SCREEN_MARGIN = 8;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

/** Debajo si entra; si no, arriba si entra; si no entra en ninguno de los dos, del lado con más lugar. */
function topOf(anchor: ScreenBox, popover: PopoverSize, screen: ScreenSize): number {
  const below = anchor.top + anchor.height + POPOVER_GAP;
  const above = anchor.top - POPOVER_GAP - popover.height;
  const roomBelow = screen.height - SCREEN_MARGIN - below;
  const roomAbove = anchor.top - POPOVER_GAP - SCREEN_MARGIN;

  if (popover.height <= roomBelow) {
    return below;
  }

  if (popover.height <= roomAbove || roomAbove > roomBelow) {
    return clamp(above, SCREEN_MARGIN, screen.height - SCREEN_MARGIN - popover.height);
  }

  return clamp(below, SCREEN_MARGIN, screen.height - SCREEN_MARGIN - popover.height);
}

/**
 * Dónde va una ventanita pegada a un ícono (`07` design.md §8): arriba o abajo según el espacio, centrada sobre el
 * ícono y corrida lo necesario para no salirse de la pantalla.
 */
export function placePopover(anchor: ScreenBox, popover: PopoverSize, screen: ScreenSize): PopoverPlace {
  const centered = anchor.left + anchor.width / 2 - popover.width / 2;

  return {
    top: topOf(anchor, popover, screen),
    left: clamp(centered, SCREEN_MARGIN, screen.width - SCREEN_MARGIN - popover.width),
  };
}
