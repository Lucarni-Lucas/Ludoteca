import { describe, expect, it } from "vitest";

import { fitInRow, type RowItem } from "@/components/library/fit-in-row";

const GAP = 8;
const MORE = 60;

function item(id: string, pinned = false, width = 100): RowItem {
  return { id, width, pinned };
}

describe("fitInRow", () => {
  it("entran todos: ninguno pasa al menú y su botón no ocupa lugar", () => {
    const items = [item("a"), item("b"), item("c")];
    const available = 3 * 100 + 2 * GAP;

    const fit = fitInRow(items, { available, gap: GAP, fixed: [], more: MORE });

    expect(fit).toEqual({ overflow: [], wraps: false });
  });

  it("faltan algunos: los últimos pasan al menú, con lugar para su botón", () => {
    const items = [item("a"), item("b"), item("c")];
    const available = 3 * 100 + 2 * GAP - 1;

    const fit = fitInRow(items, { available, gap: GAP, fixed: [], more: MORE });

    expect(fit).toEqual({ overflow: ["c"], wraps: false });
  });

  it("los elegidos entran primero, aunque sean los últimos", () => {
    const items = [item("a"), item("b"), item("c"), item("d", true)];
    const available = MORE + 2 * 100 + 2 * GAP;

    const fit = fitInRow(items, { available, gap: GAP, fixed: [], more: MORE });

    expect(fit).toEqual({ overflow: ["b", "c"], wraps: false });
  });

  it("desde el primero que no entra pasan todos, aunque uno más angosto entraría", () => {
    const items = [item("a"), item("ancho", false, 300), item("angosto", false, 20)];
    const available = MORE + 200;

    const fit = fitInRow(items, { available, gap: GAP, fixed: [], more: MORE });

    expect(fit.overflow).toEqual(["ancho", "angosto"]);
  });

  it("lo elegido que no entra baja a otro renglón, y los demás van al menú", () => {
    const items = [item("a"), item("b", true), item("c", true), item("d", true)];

    const fit = fitInRow(items, { available: 250, gap: GAP, fixed: [], more: MORE });

    expect(fit).toEqual({ overflow: ["a"], wraps: true });
  });

  it("descuenta lo que se ve siempre", () => {
    const items = [item("a"), item("b")];
    const available = 2 * 100 + GAP;

    const fit = fitInRow(items, { available, gap: GAP, fixed: [30], more: 0 });

    expect(fit.overflow).toEqual(["b"]);
  });
});
