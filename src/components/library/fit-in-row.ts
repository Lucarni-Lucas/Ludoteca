/** Algo de un renglón: cuánto mide y si tiene que quedar a la vista, porque está elegido. */
export type RowItem = Readonly<{ id: string; width: number; pinned: boolean }>;

export type RowSpace = Readonly<{
  /** Lo que mide el renglón. */
  available: number;
  gap: number;
  /** Lo que se ve siempre, además de los que se acomodan: cada uno con su ancho. */
  fixed: readonly number[];
  /** El botón de los que faltan, que ocupa lugar solo si falta alguno. */
  more: number;
}>;

export type RowFit = Readonly<{
  /** Los que no entran, en su orden. */
  overflow: readonly string[];
  /** Ni lo que tiene que quedar a la vista entra en un renglón. */
  wraps: boolean;
}>;

/** Cuáles entran en un renglón: primero los elegidos y después los demás, en su orden (`10b1` design.md §4). */
export function fitInRow(items: readonly RowItem[], { available, gap, fixed, more }: RowSpace): RowFit {
  const widthOf = (widths: readonly number[]) => widths.reduce((total, width) => total + width + gap, -gap);
  const everything = [...fixed, ...items.map(({ width }) => width)];

  if (widthOf(everything) <= available) {
    return { overflow: [], wraps: false };
  }

  const pinned = items.filter((item) => item.pinned);
  let used = widthOf([...fixed, more, ...pinned.map(({ width }) => width)]);
  const wraps = used > available;
  const overflow: string[] = [];

  for (const item of items.filter(({ pinned: isPinned }) => !isPinned)) {
    // Desde el primero que no entra, los demás también van al menú: así el orden no salta.
    if (overflow.length > 0 || used + gap + item.width > available) {
      overflow.push(item.id);
    } else {
      used += gap + item.width;
    }
  }

  // Si lo único que sobraba eran elegidos, no falta ninguno: el botón de los que faltan no va.
  return { overflow, wraps };
}
