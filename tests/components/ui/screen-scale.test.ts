import { afterEach, describe, expect, it } from "vitest";

import { screenScale } from "@/components/ui/screen-scale";

describe("screenScale", () => {
  afterEach(() => {
    document.documentElement.removeAttribute("style");
  });

  it.each([
    ["es 1 con el tamaño de letra del diseño", "16px", 1],
    ["crece con el tamaño de letra de la raíz", "20px", 1.25],
    ["es 1 si el navegador no lo dice", "", 1],
  ])("%s", (_, fontSize, expected) => {
    document.documentElement.style.fontSize = fontSize;

    const scale = screenScale();

    expect(scale).toBe(expected);
  });
});
