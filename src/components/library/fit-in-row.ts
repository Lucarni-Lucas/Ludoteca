/** Algo de un renglón: cuánto mide y si entra antes que los demás, porque está elegido. */
export type RowItem = Readonly<{ id: string; width: number; pinned: boolean }>;

/** Lo que se acomoda junto: un renglón entero o uno de sus dos lados. */
export type RowSide = Readonly<{
  items: readonly RowItem[];
  /** Lo que se ve siempre, además de los que se acomodan: cada uno con su ancho. */
  fixed: readonly number[];
  /** El botón de los que faltan, que ocupa lugar solo si falta alguno. */
  more: number;
}>;

export type RowSpace = Readonly<{ available: number; gap: number }>;

export type RowFit = Readonly<{
  /** Los que no entran, en su orden. */
  overflow: readonly string[];
}>;

type SideFit = RowFit & Readonly<{ width: number }>;

function widthOf(widths: readonly number[], gap: number): number {
  return widths.reduce((total, width) => total + width + gap, -gap);
}

function fullWidth({ items, fixed }: RowSide, gap: number): number {
  return widthOf([...fixed, ...items.map(({ width }) => width)], gap);
}

function fitSide(side: RowSide, { available, gap }: RowSpace): SideFit {
  const { items, fixed, more } = side;

  if (fullWidth(side, gap) <= available) {
    return { overflow: [], width: fullWidth(side, gap) };
  }

  const byPriority = [...items.filter(({ pinned }) => pinned), ...items.filter(({ pinned }) => !pinned)];
  const shown = new Set<string>();
  let width = widthOf([...fixed, more], gap);

  for (const item of byPriority) {
    // Desde el primero que no entra, los demás también van al menú: así el orden no salta.
    if (width + gap + item.width > available) {
      break;
    }

    width += gap + item.width;
    shown.add(item.id);
  }

  return { overflow: items.map(({ id }) => id).filter((id) => !shown.has(id)), width };
}

/** Cuáles entran en un renglón: primero los elegidos y después los demás, en su orden (`10b1` design.md §4). */
export function fitInRow(items: readonly RowItem[], { fixed, more, ...space }: RowSpace & Omit<RowSide, "items">): RowFit {
  return { overflow: fitSide({ items, fixed, more }, space).overflow };
}

/**
 * El mismo renglón para dos lados: cada uno tiene asegurada la mitad, y lo que uno no usa lo aprovecha el otro
 * (`10b1` design.md §4).
 */
export function fitInTwoSides(first: RowSide, second: RowSide, { available, gap }: RowSpace): RowFit {
  const room = available - gap;
  const guaranteed = Math.max(room / 2, room - fullWidth(second, gap));
  const start = fitSide(first, { available: guaranteed, gap });
  const end = fitSide(second, { available: room - start.width, gap });
  // Al segundo le puede sobrar lo que medía el que no le entró: el primero lo prueba de nuevo.
  const { overflow } = fitSide(first, { available: room - end.width, gap });

  return { overflow: [...overflow, ...end.overflow] };
}
