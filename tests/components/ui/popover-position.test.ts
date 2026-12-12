import { describe, expect, it } from "vitest";

import { placePopover, POPOVER_GAP, SCREEN_MARGIN } from "@/components/ui/popover-position";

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
