import { describe, expect, it } from "vitest";

import manifest from "@/app/manifest";

const THEME_BACKGROUND = "#0e1014";

describe("manifest", () => {
  it("instala la app como Ludoteca, en su propia ventana y abriendo la biblioteca", () => {
    const result = manifest();

    expect(result).toMatchObject({
      name: "Ludoteca",
      short_name: "Ludoteca",
      display: "standalone",
      start_url: "/library",
    });
  });

  it("usa el fondo oscuro del tema de fondo y de color del tema", () => {
    const result = manifest();

    expect(result.background_color).toBe(THEME_BACKGROUND);
    expect(result.theme_color).toBe(THEME_BACKGROUND);
  });

  it("trae un ícono de 192, uno de 512 y uno «maskable»", () => {
    const result = manifest();

    expect(result.icons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ sizes: "192x192", purpose: "any" }),
        expect.objectContaining({ sizes: "512x512", purpose: "any" }),
        expect.objectContaining({ sizes: "512x512", purpose: "maskable" }),
      ]),
    );
  });

  it("nombra los íconos por las rutas que se sirven sin sesión", () => {
    const result = manifest();

    expect(result.icons?.map((icon) => icon.src)).toEqual(["/icon/192", "/icon/512", "/icon/maskable"]);
  });
});
