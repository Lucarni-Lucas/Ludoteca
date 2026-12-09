import { describe, expect, it } from "vitest";

import { addRecentSearch } from "@/model/game/recent-searches";

describe("addRecentSearch", () => {
  it("guarda la nueva primero y deja 4", () => {
    const list = ["hades", "celeste", "limbo", "portal"];

    const recent = addRecentSearch(list, "frostpunk");

    expect(recent).toEqual(["frostpunk", "hades", "celeste", "limbo"]);
  });

  it("saca la repetida sin distinguir mayúsculas ni acentos", () => {
    const list = ["hades", "Pokémon", "limbo"];

    const recent = addRecentSearch(list, "pokemon");

    expect(recent).toEqual(["pokemon", "hades", "limbo"]);
  });

  it("ignora menos de 2 letras", () => {
    const list = ["hades"];

    const recent = addRecentSearch(list, " c ");

    expect(recent).toEqual(["hades"]);
  });

  it("quita los espacios de alrededor", () => {
    const recent = addRecentSearch([], "  hades  ");

    expect(recent).toEqual(["hades"]);
  });

  it("«fros» seguido de «frostpunk» deja solo «frostpunk»", () => {
    const list = addRecentSearch(["hades"], "fros");

    const recent = addRecentSearch(list, "frostpunk");

    expect(recent).toEqual(["frostpunk", "hades"]);
  });

  it("«frostpunk» seguido de «fros» deja solo «fros»", () => {
    const list = addRecentSearch(["hades"], "frostpunk");

    const recent = addRecentSearch(list, "fros");

    expect(recent).toEqual(["fros", "hades"]);
  });

  it("no reemplaza una búsqueda vieja que se continúa si no es la última", () => {
    const list = ["hades", "fros"];

    const recent = addRecentSearch(list, "frostpunk");

    expect(recent).toEqual(["frostpunk", "hades", "fros"]);
  });
});
