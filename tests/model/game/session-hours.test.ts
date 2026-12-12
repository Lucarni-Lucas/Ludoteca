import { describe, expect, it } from "vitest";

import { filterLibrary, NO_FILTERS } from "@/model/game/filters";
import { hasPlayedHours, playedHours, playedMinutes } from "@/model/game/library-game";
import { sortLibrary } from "@/model/game/sort";

import { buildCopy, buildGame } from "./library-fixtures";

const MINUTES_PER_HOUR = 60;

function steamCopy(hours: number) {
  return buildCopy({ storeId: "steam", storeName: "Steam", playtimeMinutes: hours * MINUTES_PER_HOUR });
}

const PHYSICAL_SWITCH = buildCopy({ storeId: "switch", storeName: "Nintendo Switch", kind: "physical", playtimeMinutes: null });

describe("horas jugadas con las sesiones del diario", () => {
  it("Total a mano", () => {
    const hades = buildGame({ title: "Hades", manualPlayedMinutes: 70 * MINUTES_PER_HOUR, copies: [steamCopy(64)] });

    const hours = playedHours(hades);

    expect(hours).toBe(70);
  });

  it("Horas de la tienda", () => {
    const hades = buildGame({ title: "Hades", copies: [steamCopy(64)], sessionMinutes: 5 * MINUTES_PER_HOUR });

    const hours = playedHours(hades);

    expect(hours).toBe(64);
  });

  it("Suma de sesiones", () => {
    const stardew = buildGame({ title: "Stardew Valley", copies: [PHYSICAL_SWITCH], sessionMinutes: 130 + 185 });

    const minutes = playedMinutes(stardew);

    expect(minutes).toBe(315);
    expect(playedHours(stardew)).toBe(5.25);
  });

  it("Borrar el total a mano", () => {
    const hades = buildGame({ title: "Hades", manualPlayedMinutes: null, copies: [steamCopy(64)], sessionMinutes: 300 });

    const hours = playedHours(hades);

    expect(hours).toBe(64);
  });

  it("Tienda en cero", () => {
    const celeste = buildGame({ title: "Celeste", copies: [steamCopy(0)], sessionMinutes: 3 * MINUTES_PER_HOUR });

    const hours = playedHours(celeste);

    expect(hours).toBe(3);
  });

  it("Las notas no suman horas", () => {
    // Una nota no tiene tiempo: la suma de sesiones que llega del diario es la misma con o sin ella.
    const before = buildGame({ copies: [PHYSICAL_SWITCH], sessionMinutes: 315 });
    const after = buildGame({ copies: [PHYSICAL_SWITCH], sessionMinutes: 315 });

    const hours = [playedHours(before), playedHours(after)];

    expect(hours).toEqual([5.25, 5.25]);
  });

  it("una copia con 0 h y otra con 2 h dan las 2 h de la tienda aunque haya sesiones", () => {
    const game = buildGame({ copies: [steamCopy(0), buildCopy({ id: "gog", playtimeMinutes: 120 })], sessionMinutes: 600 });

    const hours = playedHours(game);

    expect(hours).toBe(2);
  });

  it("una copia de Steam con 0 h y sin sesiones sigue dando 0", () => {
    const game = buildGame({ copies: [steamCopy(0)] });

    const result = { hours: playedHours(game), has: hasPlayedHours(game) };

    expect(result).toEqual({ hours: 0, has: true });
  });

  it("un juego sin copias con sesiones tiene horas para filtrar y ordenar", () => {
    const withSessions = buildGame({ id: "a", title: "Con sesiones", sessionMinutes: 3 * MINUTES_PER_HOUR });
    const without = buildGame({ id: "b", title: "Sin nada" });

    const filtered = filterLibrary([withSessions, without], { ...NO_FILTERS, played: { min: 2, max: null } });
    const sorted = sortLibrary([without, withSessions], "played");

    expect(hasPlayedHours(withSessions)).toBe(true);
    expect(filtered.map(({ title }) => title)).toEqual(["Con sesiones"]);
    expect(sorted.map(({ title }) => title)).toEqual(["Con sesiones", "Sin nada"]);
  });

  it("uno con copias sin horas y sin sesiones sigue dando 0", () => {
    const game = buildGame({ copies: [PHYSICAL_SWITCH] });

    const hours = playedHours(game);

    expect(hours).toBe(0);
  });
});
