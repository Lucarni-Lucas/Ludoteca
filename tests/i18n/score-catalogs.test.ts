import { describe, expect, it } from "vitest";

import { SCORE_RANGES } from "@/model/game/score";

import { catalogEntries } from "./catalog-entries";

const es = catalogEntries("es");
const en = catalogEntries("en");

describe("nombres de los rangos del puntaje", () => {
  it("cada clave de rango tiene su texto en los dos idiomas", () => {
    const keys = SCORE_RANGES.map((range) => `score.labels.${range}`);

    const missing = keys.filter((key) => !es.has(key) || !en.has(key));

    expect(missing).toEqual([]);
  });

  it("los nombres en español son los de la spec", () => {
    const names = SCORE_RANGES.map((range) => es.get(`score.labels.${range}`));

    expect(names).toEqual([
      "Horrible",
      "Muy malo",
      "Malo",
      "Flojo",
      "Regular",
      "Pasable",
      "Bueno",
      "Muy bueno",
      "Excelente",
      "Obra maestra",
    ]);
  });
});
