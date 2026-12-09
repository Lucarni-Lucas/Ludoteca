import { describe, expect, it } from "vitest";

import { searchLibrary } from "@/model/game/check-search";
import type { LibraryGame } from "@/model/game/library-game";

import { buildCopy, buildGame } from "./library-fixtures";

function titlesOf(search: ReturnType<typeof searchLibrary<LibraryGame>>): readonly string[] {
  return search.kind === "results" ? search.results.map((game) => game.title) : [];
}

describe("searchLibrary", () => {
  it("Búsqueda corta", () => {
    const games = [buildGame({ id: "civ", title: "Civilization VI" }), buildGame({ id: "hades", title: "Hades" })];

    const search = searchLibrary(games, "civ");

    expect(titlesOf(search)).toEqual(["Civilization VI"]);
  });

  it("Nombre alternativo", () => {
    const games = [buildGame({ title: "Grand Theft Auto V", alternativeNames: ["GTA V", "GTA 5"] })];

    const search = searchLibrary(games, "GTA V");

    expect(titlesOf(search)).toEqual(["Grand Theft Auto V"]);
  });

  it("Una sola letra", () => {
    const games = [buildGame({ title: "Civilization VI" })];

    const search = searchLibrary(games, "c");

    expect(search).toEqual({ kind: "tooShort" });
  });

  it("busca con dos letras aunque tengan espacios alrededor", () => {
    const games = [buildGame({ title: "Civilization VI" })];

    const search = searchLibrary(games, "  ci  ");

    expect(titlesOf(search)).toEqual(["Civilization VI"]);
  });

  it("una letra con espacios alrededor sigue siendo corta", () => {
    const games = [buildGame({ title: "Civilization VI" })];

    const search = searchLibrary(games, "  c  ");

    expect(search).toEqual({ kind: "tooShort" });
  });

  it("encuentra sin distinguir mayúsculas ni acentos", () => {
    const games = [buildGame({ title: "Pokémon Legends: Arceus" })];

    const search = searchLibrary(games, "POKEMON");

    expect(titlesOf(search)).toEqual(["Pokémon Legends: Arceus"]);
  });

  it("incluye los juegos ocultos y los que ya no tiene", () => {
    const hidden = buildGame({ id: "oculto", title: "8BitMMO", hidden: true });
    const lost = buildGame({
      id: "perdido",
      title: "8Bit Hordes",
      copies: [buildCopy({ kind: "subscription", lostAt: "2026-01-01", lostReason: "subscription_ended" })],
    });

    const search = searchLibrary([hidden, lost], "8bit");

    expect(titlesOf(search)).toEqual(["8Bit Hordes", "8BitMMO"]);
  });

  it("ordena primero lo que empieza igual, después lo que lo contiene y al final los nombres alternativos", () => {
    const games = [
      buildGame({ id: "alt", title: "Beyond Earth", alternativeNames: ["Civ: Beyond Earth"] }),
      buildGame({ id: "sid", title: "Sid Meier's Civilization" }),
      buildGame({ id: "vi", title: "Civilization VI" }),
      buildGame({ id: "v", title: "Civilization V" }),
    ];

    const search = searchLibrary(games, "civ");

    expect(titlesOf(search)).toEqual(["Civilization V", "Civilization VI", "Sid Meier's Civilization", "Beyond Earth"]);
  });

  it("devuelve una lista vacía si nada coincide", () => {
    const games = [buildGame({ title: "Hades" })];

    const search = searchLibrary(games, "Hades II");

    expect(search).toEqual({ kind: "results", results: [] });
  });
});
