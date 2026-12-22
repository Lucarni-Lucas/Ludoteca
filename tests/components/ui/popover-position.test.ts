import { describe, expect, it } from "vitest";

import { EDGE_MARGIN, placePopover, POPOVER_GAP, SCREEN_MARGIN } from "@/components/ui/popover-position";

const SCREEN = { width: 390, height: 844 };
const POPOVER = { width: 200, height: 60 };
const ICON_SIZE = 18;

function icon(top: number, left: number) {
  return { top, left, width: ICON_SIZE, height: ICON_SIZE };
}

describe("placePopover", () => {
  it("con lugar abajo, va debajo del ícono y centrada sobre él", () => {
    const anchor = icon(300, 186);

    const place = placePopover(anchor, POPOVER, SCREEN);

    expect(place).toEqual({ top: 300 + ICON_SIZE + POPOVER_GAP, left: 186 + ICON_SIZE / 2 - POPOVER.width / 2 });
  });

  it("sin lugar abajo, va arriba del ícono", () => {
    const anchor = icon(800, 186);

    const place = placePopover(anchor, POPOVER, SCREEN);

    expect(place.top).toBe(800 - POPOVER_GAP - POPOVER.height);
  });

  it("sin lugar en ninguno de los dos, va del lado con más lugar y no se sale de la pantalla", () => {
    const tall = { width: 200, height: 500 };

    const nearTop = placePopover(icon(200, 186), tall, SCREEN);
    const nearBottom = placePopover(icon(600, 186), tall, SCREEN);

    expect(nearTop.top).toBe(200 + ICON_SIZE + POPOVER_GAP);
    expect(nearTop.top + tall.height).toBeLessThanOrEqual(SCREEN.height);
    expect(nearBottom.top).toBe(600 - POPOVER_GAP - tall.height);
  });

  it.each([
    { name: "izquierdo", left: 4, expected: SCREEN_MARGIN },
    { name: "derecho", left: 380, expected: SCREEN.width - SCREEN_MARGIN - POPOVER.width },
  ])("pegado al borde $name de la pantalla, se corre para quedar adentro", ({ left, expected }) => {
    const anchor = icon(300, left);

    const place = placePopover(anchor, POPOVER, SCREEN);

    expect(place.left).toBe(expected);
  });

  it("más ancha que la pantalla, arranca en el margen", () => {
    const wide = { width: 500, height: 60 };

    const place = placePopover(icon(300, 186), wide, SCREEN);

    expect(place.left).toBe(SCREEN_MARGIN);
  });
});

describe("placePopover de un menú", () => {
  const WIDE_SCREEN = { width: 1440, height: 900 };
  const MENU = { width: 280, height: 330 };
  const OPTIONS = { gap: 8, align: "edge" } as const;

  function button(left: number, width: number) {
    return { top: 287, left, width, height: 36 };
  }

  it("va a 8 px de su botón y pegado a su borde izquierdo", () => {
    const anchor = button(827, 137);

    const place = placePopover(anchor, MENU, WIDE_SCREEN, OPTIONS);

    expect(place).toEqual({ top: 287 + 36 + 8, left: 827 });
  });

  it("si así se sale del margen de la página, va pegado a su borde derecho", () => {
    const anchor = button(1126, 144);

    const place = placePopover(anchor, MENU, WIDE_SCREEN, OPTIONS);

    expect(place.left + MENU.width).toBe(1126 + 144);
    expect(place.left + MENU.width).toBeLessThanOrEqual(WIDE_SCREEN.width - EDGE_MARGIN);
  });

  it("los del final de la fila van siempre pegados a su borde derecho", () => {
    const anchor = button(900, 200);

    const place = placePopover(anchor, MENU, WIDE_SCREEN, { ...OPTIONS, align: "end" });

    expect(place.left + MENU.width).toBe(900 + 200);
  });

  it("si no entra de ningún lado, se corre para quedar en la pantalla", () => {
    const narrow = { width: 300, height: 900 };

    const place = placePopover(button(100, 60), MENU, narrow, OPTIONS);

    expect(place.left).toBe(SCREEN_MARGIN);
  });

  it("pedida arriba, va arriba mientras entre, y si no, abajo", () => {
    const options = { ...OPTIONS, side: "above" } as const;

    const withRoom = placePopover({ ...button(100, 60), top: 500 }, MENU, WIDE_SCREEN, options);
    const withoutRoom = placePopover(button(100, 60), MENU, WIDE_SCREEN, options);

    expect(withRoom.top).toBe(500 - 8 - MENU.height);
    expect(withoutRoom.top).toBe(287 + 36 + 8);
  });

  it("en una pantalla más grande, la separación y los márgenes crecen igual que lo demás", () => {
    const screen = { width: 1920, height: 1000, scale: 1.25 };

    const below = placePopover(button(100, 60), MENU, screen, OPTIONS);
    const cornered = placePopover(button(0, 60), { width: 1900, height: 200 }, screen, OPTIONS);

    expect(below.top).toBe(287 + 36 + 8 * 1.25);
    expect(cornered.left).toBe(SCREEN_MARGIN * 1.25);
  });
});
