import { describe, expect, it } from "vitest";

import { DEFAULT_REASONS } from "@/model/status/reason";

import { catalogEntries } from "./catalog-entries";

const es = catalogEntries("es");
const en = catalogEntries("en");

describe("nombres por defecto de los motivos", () => {
  it("cada system_key de DEFAULT_REASONS tiene su nombre en los dos idiomas", () => {
    const keys = DEFAULT_REASONS.map(({ systemKey }) => `reasons.defaults.${systemKey}`);

    const missing = keys.filter((key) => !es.has(key) || !en.has(key));

    expect(missing).toEqual([]);
  });

  it("el nombre por defecto en español es el que se guarda de fábrica", () => {
    const pairs = DEFAULT_REASONS.map(({ systemKey, name }) => [name, es.get(`reasons.defaults.${systemKey}`)]);

    const different = pairs.filter(([stored, shown]) => stored !== shown);

    expect(different).toEqual([]);
  });
});
