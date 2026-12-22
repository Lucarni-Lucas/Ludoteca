/** Una caja en la pantalla, como la da `getBoundingClientRect`. */
export type ScreenBox = Readonly<{ top: number; left: number; width: number; height: number }>;

export type PopoverSize = Readonly<{ width: number; height: number }>;

export type ScreenSize = Readonly<{ width: number; height: number }>;

export type PopoverPlace = Readonly<{ top: number; left: number }>;

/** La distancia entre el ícono y la ventanita. */
export const POPOVER_GAP = 6;

/** Lo mínimo que la ventanita deja libre hasta el borde de la pantalla. */
export const SCREEN_MARGIN = 8;

/** Una ventanita alineada a un borde de su botón deja libre, del otro lado, el margen de la página. */
export const EDGE_MARGIN = 40;

export type PopoverOptions = Readonly<{
  gap?: number;
  /** Centrada sobre el ícono, pegada al borde del botón donde entra, o siempre al derecho. */
  align?: "center" | "edge" | "end";
  /** De qué lado va si entra en los dos. */
  side?: "below" | "above";
}>;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

/** Del lado pedido si entra; si no, del otro si entra; si no entra en ninguno de los dos, del lado con más lugar. */
function goesAbove(height: number, roomAbove: number, roomBelow: number, side: "below" | "above"): boolean {
  const fitsAbove = height <= roomAbove;
  const fitsBelow = height <= roomBelow;

  if (fitsAbove && fitsBelow) {
    return side === "above";
  }

  return fitsAbove || (!fitsBelow && roomAbove > roomBelow);
}

function topOf(anchor: ScreenBox, popover: PopoverSize, screen: ScreenSize, gap: number, side: "below" | "above"): number {
  const below = anchor.top + anchor.height + gap;
  const above = anchor.top - gap - popover.height;
  const roomBelow = screen.height - SCREEN_MARGIN - below;
  const roomAbove = anchor.top - gap - SCREEN_MARGIN;
  const lowest = screen.height - SCREEN_MARGIN - popover.height;

  if (goesAbove(popover.height, roomAbove, roomBelow, side)) {
    return clamp(above, SCREEN_MARGIN, lowest);
  }

  // Si entra abajo no se ajusta: al desplazar la página se va con su ícono.
  return popover.height <= roomBelow ? below : clamp(below, SCREEN_MARGIN, lowest);
}

function endLeft(anchor: ScreenBox, popover: PopoverSize): number {
  return anchor.left + anchor.width - popover.width;
}

/** Al borde izquierdo del botón; si así se sale de la página, al derecho. */
function edgeLeft(anchor: ScreenBox, popover: PopoverSize, screen: ScreenSize): number {
  const fits = anchor.left + popover.width <= screen.width - EDGE_MARGIN;
  return fits ? anchor.left : endLeft(anchor, popover);
}

function centeredLeft(anchor: ScreenBox, popover: PopoverSize): number {
  return anchor.left + anchor.width / 2 - popover.width / 2;
}

function leftOf(anchor: ScreenBox, popover: PopoverSize, screen: ScreenSize, align: PopoverOptions["align"]): number {
  switch (align) {
    case "edge":
      return edgeLeft(anchor, popover, screen);
    case "end":
      return endLeft(anchor, popover);
    default:
      return centeredLeft(anchor, popover);
  }
}

/**
 * Dónde va una ventanita pegada a un ícono o a un botón (`07` design.md §8, `10b1` design.md §5): arriba o abajo según
 * el espacio, y corrida lo necesario para no salirse de la pantalla.
 */
export function placePopover(
  anchor: ScreenBox,
  popover: PopoverSize,
  screen: ScreenSize,
  { gap = POPOVER_GAP, align, side = "below" }: PopoverOptions = {},
): PopoverPlace {
  const left = leftOf(anchor, popover, screen, align);

  return {
    top: topOf(anchor, popover, screen, gap, side),
    left: clamp(left, SCREEN_MARGIN, screen.width - SCREEN_MARGIN - popover.width),
  };
}
