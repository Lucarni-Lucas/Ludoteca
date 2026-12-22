import { globSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const MEASURES = /[\d.]+[a-z]*/g;
const COMMENTS = /\/\*[\s\S]*?\*\//g;
const MEDIA_QUERIES = /@media[^{]*/g;
/** Las líneas de 1 a 3 px se ven igual en todas las pantallas, y 999 px es «todo lo redondo que se pueda». */
const THICKEST_LINE = 3;
const FULLY_ROUND = 999;

function fixedSizes(css: string): number[] {
  const rules = css.replace(COMMENTS, "").replace(MEDIA_QUERIES, "");
  const measures = Array.from(rules.matchAll(MEASURES), ([measure]) => measure);
  const sizes = measures.filter((measure) => measure.endsWith("px")).map((measure) => Number.parseFloat(measure));
  return sizes.filter((size) => size > THICKEST_LINE && size !== FULLY_ROUND);
}

describe("las medidas de los estilos (10b1 design.md §13)", () => {
  it("ningún archivo tiene una medida en px que no crezca con la pantalla", () => {
    const files = globSync("src/**/*.css");

    const withFixedSizes = files.filter((file) => fixedSizes(readFileSync(file, "utf8")).length > 0);

    expect(files.length).toBeGreaterThan(0);
    expect(withFixedSizes).toEqual([]);
  });

  it("deja en px los cortes de pantalla, las líneas, los comentarios y lo redondo", () => {
    const css = `
      /* 40 px del diseño: 40px */
      .card { border: 1px solid; outline: 3px solid; border-radius: 999px; }
      @media (min-width: 1024px) { .card { padding: 1rem; } }
    `;

    const sizes = fixedSizes(css);

    expect(sizes).toEqual([]);
  });

  it("encuentra una medida en px, también si resta o tiene decimales", () => {
    const css = "@media (min-width: 1024px) { .card { margin: -6px 1rem 4.5px; } }";

    const sizes = fixedSizes(css);

    expect(sizes).toEqual([6, 4.5]);
  });

  it("ningún dibujo tiene su tamaño escrito en px: o usa iconSize, o lo pone el estilo de donde va", () => {
    // Los de `art/` los mide quien los usa, y `app-icon` arma con uno las imágenes de la app, que van en px.
    const files = globSync("src/**/*.tsx").filter((file) => !file.includes("components/art/"));

    const withFixedDrawings = files.filter((file) => /<svg(?![^>]*\{\.\.\.iconSize\()/.test(readFileSync(file, "utf8")));

    expect(withFixedDrawings).toEqual([]);
  });
});
