import { describe, expect, it } from "vitest";

import { fitInRow, fitInTwoSides, type RowItem, type RowSide } from "@/components/library/fit-in-row";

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

    expect(fit).toEqual({ overflow: [] });
  });

  it("faltan algunos: los últimos pasan al menú, con lugar para su botón", () => {
    const items = [item("a"), item("b"), item("c")];
    const available = 3 * 100 + 2 * GAP - 1;

    const fit = fitInRow(items, { available, gap: GAP, fixed: [], more: MORE });

    expect(fit).toEqual({ overflow: ["c"] });
  });

  it("los elegidos entran primero, aunque sean los últimos", () => {
    const items = [item("a"), item("b"), item("c"), item("d", true)];
    const available = MORE + 2 * 100 + 2 * GAP;

    const fit = fitInRow(items, { available, gap: GAP, fixed: [], more: MORE });

    expect(fit).toEqual({ overflow: ["b", "c"] });
  });

  it("desde el primero que no entra pasan todos, aunque uno más angosto entraría", () => {
    const items = [item("a"), item("ancho", false, 300), item("angosto", false, 20)];
    const available = MORE + 200;

    const fit = fitInRow(items, { available, gap: GAP, fixed: [], more: MORE });

    expect(fit.overflow).toEqual(["ancho", "angosto"]);
  });

  it("los elegidos que no entran también van al menú, después de los primeros elegidos", () => {
    const items = [item("a"), item("b", true), item("c", true), item("d", true)];
    const available = MORE + 2 * 100 + 2 * GAP;

    const fit = fitInRow(items, { available, gap: GAP, fixed: [], more: MORE });

    expect(fit).toEqual({ overflow: ["a", "d"] });
  });

  it("descuenta lo que se ve siempre", () => {
    const items = [item("a"), item("b")];
    const available = 2 * 100 + GAP;

    const fit = fitInRow(items, { available, gap: GAP, fixed: [30], more: 0 });

    expect(fit.overflow).toEqual(["b"]);
  });
});

describe("fitInTwoSides", () => {
  const HALF = MORE + 2 * 100 + 2 * GAP;
  const AVAILABLE = 2 * HALF + GAP;

  function side(ids: readonly string[], pinned: readonly string[] = []): RowSide {
    return { items: ids.map((id) => item(id, pinned.includes(id))), fixed: [], more: MORE };
  }

  it("si los dos lados entran enteros, no falta ninguno", () => {
    const first = side(["a", "b", "c"]);
    const second = side(["x", "y"]);

    const fit = fitInTwoSides(first, second, { available: 5 * 100 + 4 * GAP, gap: GAP });

    expect(fit).toEqual({ overflow: [] });
  });

  it("Los dos lados llenos: cada uno usa su mitad", () => {
    const first = side(["a", "b", "c", "d", "e"]);
    const second = side(["v", "w", "x", "y", "z"]);

    const fit = fitInTwoSides(first, second, { available: AVAILABLE, gap: GAP });

    expect(fit).toEqual({ overflow: ["c", "d", "e", "x", "y", "z"] });
  });

  it("si «También» no usa su mitad, la aprovecha el grupo abierto", () => {
    const first = side(["a", "b", "c", "d", "e"]);
    const second = side(["x"]);

    const fit = fitInTwoSides(first, second, { available: AVAILABLE, gap: GAP });

    expect(fit).toEqual({ overflow: ["d", "e"] });
  });

  it("si el grupo abierto no usa su mitad, la aprovecha «También»", () => {
    const first = side(["a"]);
    const second = side(["v", "w", "x", "y", "z"]);

    const fit = fitInTwoSides(first, second, { available: AVAILABLE, gap: GAP });

    expect(fit).toEqual({ overflow: ["y", "z"] });
  });

  it("lo que le sobra a «También» después de sacar uno ancho lo usa el grupo abierto", () => {
    const first = side(["a", "b", "c", "d", "e"]);
    const second: RowSide = { items: [item("x"), item("muy ancho", false, 400)], fixed: [], more: MORE };

    const fit = fitInTwoSides(first, second, { available: AVAILABLE, gap: GAP });

    expect(fit).toEqual({ overflow: ["d", "e", "muy ancho"] });
  });

  it("en su mitad, el grupo abierto deja entrar primero a los elegidos", () => {
    const first = side(["a", "b", "c", "d", "e"], ["d", "e"]);
    const second = side(["v", "w", "x", "y", "z"]);

    const fit = fitInTwoSides(first, second, { available: AVAILABLE, gap: GAP });

    expect(fit.overflow).toEqual(["a", "b", "c", "x", "y", "z"]);
  });
});
