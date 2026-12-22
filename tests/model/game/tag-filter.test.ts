import { describe, expect, it } from "vitest";

import { clearedFilters, filterLibrary, hasActiveFilters, NO_FILTERS } from "@/model/game/filters";
import { parseLibraryView, serializeLibraryView } from "@/model/game/filter-params";
import { DEFAULT_SORT } from "@/model/game/sort";
import { listTagOptions } from "@/model/game/summary";

import { buildGame, statusByKey } from "./library-fixtures";

const SEA = buildGame({ id: "sea", title: "Sea of Thieves", tags: ["Para jugar con amigos"], status: statusByKey("playing") });
const DISCO = buildGame({ id: "disco", title: "Disco Elysium", tags: ["Narrativo"], status: statusByKey("backlog") });
const OUTER = buildGame({ id: "outer", title: "Outer Wilds", tags: ["Narrativo"], status: statusByKey("playing") });
const HADES = buildGame({ id: "hades", title: "Hades" });
const GAMES = [SEA, DISCO, OUTER, HADES];

function titles(games: readonly { title: string }[]): string[] {
  return games.map(({ title }) => title);
}

describe("filtro por etiqueta", () => {
  it("Una etiqueta", () => {
    const filters = { ...NO_FILTERS, tags: ["Para jugar con amigos"] };

    const result = filterLibrary(GAMES, filters);

    expect(titles(result)).toEqual(["Sea of Thieves"]);
  });

  it("Combinada con el estado", () => {
    const filters = { ...NO_FILTERS, tags: ["Narrativo"], groups: ["not_started" as const] };

    const result = filterLibrary(GAMES, filters);

    expect(titles(result)).toEqual(["Disco Elysium"]);
  });

  it("Sin etiquetas: no hay opciones para el filtro", () => {
    const games = [HADES, buildGame({ id: "otro", title: "Otro" })];

    const options = listTagOptions(games, "exclude");

    expect(options).toEqual([]);
  });

  it("Índice e Indie: en orden alfabético, sin distinguir mayúsculas ni tildes", () => {
    const games = [buildGame({ tags: ["Narrativo", "Indie", "Índice", "cooperativo"] })];

    const options = listTagOptions(games, "exclude");

    expect(options.map(({ tag }) => tag)).toEqual(["cooperativo", "Índice", "Indie", "Narrativo"]);
  });

  it("dos etiquetas valen «cualquiera de ellas», sin distinguir mayúsculas", () => {
    const filters = { ...NO_FILTERS, tags: ["narrativo", "Para jugar con amigos"] };

    const result = filterLibrary(GAMES, filters);

    expect(titles(result)).toEqual(["Sea of Thieves", "Disco Elysium", "Outer Wilds"]);
  });

  it("cuenta los juegos de cada etiqueta", () => {
    const games = GAMES;

    const options = listTagOptions(games, "exclude");

    expect(options).toEqual([
      { tag: "Narrativo", count: 2 },
      { tag: "Para jugar con amigos", count: 1 },
    ]);
  });

  it("un juego oculto no suma su etiqueta con «No mostrar»", () => {
    const games = [{ ...SEA, hidden: true }, DISCO];

    const hiddenOut = listTagOptions(games, "exclude");
    const shown = listTagOptions(games, "include");

    expect(hiddenOut).toEqual([{ tag: "Narrativo", count: 1 }]);
    expect(shown).toHaveLength(2);
  });

  it("cuenta como filtro activo y «Limpiar» la saca", () => {
    const filters = { ...NO_FILTERS, tags: ["Narrativo"] };

    const cleared = clearedFilters(filters);

    expect(hasActiveFilters(filters)).toBe(true);
    expect(cleared.tags ?? []).toEqual([]);
    expect(hasActiveFilters(cleared)).toBe(false);
  });
});

describe("la etiqueta en la URL", () => {
  it("una etiqueta con coma sobrevive a la URL, repetida una vez por etiqueta", () => {
    const view = { filters: { ...NO_FILTERS, tags: ["Corto, intenso", "Narrativo"] }, sort: DEFAULT_SORT };

    const search = serializeLibraryView(view);

    expect(search).toBe("etiqueta=Corto%2C+intenso&etiqueta=Narrativo");
    expect(parseLibraryView(search).filters.tags).toEqual(["Corto, intenso", "Narrativo"]);
  });

  it("sin etiquetas la URL no cambia y la vista queda como siempre", () => {
    const view = { filters: NO_FILTERS, sort: DEFAULT_SORT };

    const search = serializeLibraryView(view);

    expect(search).toBe("");
    expect(parseLibraryView(search).filters).toEqual(NO_FILTERS);
  });
});
