"use client";

import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react";

import { fitInRow, fitInTwoSides, type RowFit, type RowSide } from "@/components/library/fit-in-row";

const EVERYTHING_FITS: RowFit = { overflow: [] };

/** Fuera del renglón, pero en la página: así se puede volver a medir. No se ve ni recibe el foco. */
const OUT_OF_THE_ROW: CSSProperties = { position: "absolute", top: 0, left: 0, visibility: "hidden" };

/** Las marcas que lee la medición; lo que no lleva ninguna se ve siempre. */
const ITEM_ATTRIBUTE = "data-fit-item";
const PINNED_ATTRIBUTE = "data-fit-pinned";
const MORE_ATTRIBUTE = "data-fit-more";
/** Un renglón repartido lleva sus dos lados en un contenedor cada uno, con `display: contents`. */
const SIDE_ATTRIBUTE = "data-fit-side";

function outerWidth(element: Element): number {
  const { marginLeft, marginRight } = getComputedStyle(element);
  return element.getBoundingClientRect().width + (Number.parseFloat(marginLeft) || 0) + (Number.parseFloat(marginRight) || 0);
}

function readSide(container: Element): RowSide {
  const children = [...container.children];
  const items = children.filter((child) => child.hasAttribute(ITEM_ATTRIBUTE));
  const more = children.find((child) => child.hasAttribute(MORE_ATTRIBUTE));

  return {
    items: items.map((item) => ({
      id: item.getAttribute(ITEM_ATTRIBUTE) ?? "",
      width: outerWidth(item),
      pinned: item.hasAttribute(PINNED_ATTRIBUTE),
    })),
    fixed: children.filter((child) => child !== more && !items.includes(child)).map(outerWidth),
    more: more ? outerWidth(more) : 0,
  };
}

function measure(row: HTMLElement): RowFit {
  // Escondido no mide nada: se vuelve a medir cuando aparece.
  if (row.clientWidth === 0) {
    return EVERYTHING_FITS;
  }

  const space = { available: row.clientWidth, gap: Number.parseFloat(getComputedStyle(row).columnGap) || 0 };
  const [first, second] = [...row.children].filter((child) => child.hasAttribute(SIDE_ATTRIBUTE)).map(readSide);

  if (second) {
    return fitInTwoSides(first, second, space);
  }

  const { items, ...rest } = first ?? readSide(row);
  return fitInRow(items, { ...rest, ...space });
}

function isSameFit(a: RowFit, b: RowFit): boolean {
  return a.overflow.join() === b.overflow.join();
}

/**
 * Qué entra en un renglón sin deslizar (`10b1` design.md §4). Mide después de dibujar y antes de que se vea, así que
 * los que no entran no aparecen ni un instante. Con `paused` no vuelve a medir: con un menú abierto, su botón no se
 * puede mudar.
 */
export function useFittingItems<Row extends HTMLElement>({ paused = false }: Readonly<{ paused?: boolean }> = {}) {
  const row = useRef<Row>(null);
  const [fit, setFit] = useState<RowFit | null>(null);
  const isPaused = useRef(paused);

  function update(): void {
    if (row.current && !isPaused.current) {
      const next = measure(row.current);
      setFit((current) => (current && isSameFit(current, next) ? current : next));
    }
  }

  const latestUpdate = useRef(update);

  // Sin dependencias: un nombre, una cantidad o algo elegido cambian los anchos.
  useLayoutEffect(() => {
    isPaused.current = paused;
    latestUpdate.current = update;
    update();
  });

  useEffect(() => {
    const element = row.current;
    const remeasure = () => latestUpdate.current();

    // Con la tipografía de la app ya cargada, las letras miden otra cosa. jsdom no tiene ninguno de los dos.
    void document.fonts?.ready.then(remeasure);

    if (!element || typeof ResizeObserver === "undefined") {
      return undefined;
    }

    const observer = new ResizeObserver(remeasure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const { overflow } = fit ?? EVERYTHING_FITS;

  return {
    /** Hasta medir, el renglón se corta en el borde. */
    rowProps: { ref: row, "data-measured": fit ? "" : undefined },
    sideProps: { [SIDE_ATTRIBUTE]: "" },
    overflow,
    itemProps: (id: string, pinned = false) => ({
      [ITEM_ATTRIBUTE]: id,
      [PINNED_ATTRIBUTE]: pinned ? "" : undefined,
      style: overflow.includes(id) ? OUT_OF_THE_ROW : undefined,
    }),
    /** El botón de los que faltan: sin ninguno, se mide pero no se ve. */
    moreProps: (needed: boolean) => ({ [MORE_ATTRIBUTE]: "", style: needed ? undefined : OUT_OF_THE_ROW }),
  };
}
