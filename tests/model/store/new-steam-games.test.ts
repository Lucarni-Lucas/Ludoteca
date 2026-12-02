import { describe, expect, it } from "vitest";

import { planNewSteamGames, type SteamGameMatch } from "@/model/store/steam-sync";
import { DEFAULT_STATUSES, type Status } from "@/model/status/status";

import { ACCOUNT, APP, igdbGame, owned, steamCopy, syncState, TODAY } from "./steam-sync-fixtures";

const STATUSES: readonly Status[] = DEFAULT_STATUSES.map((value) => ({ ...value, id: `id-${value.systemKey}` }));
const CONTEXT = { accountId: ACCOUNT, today: TODAY, statuses: STATUSES };
const CELESTE = igdbGame(26226, "Celeste");
const CIV6 = igdbGame(19560, "Sid Meier's Civilization VI");

function matches(entries: Record<string, SteamGameMatch>): ReadonlyMap<string, SteamGameMatch> {
  return new Map(Object.entries(entries));
}

describe("planNewSteamGames", () => {
  it("Compra nueva sin jugar", () => {
    const celeste = owned(APP.celeste, "Celeste");

    const plan = planNewSteamGames([celeste], matches({ [APP.celeste]: CELESTE }), syncState(), CONTEXT);

    expect(plan.games).toEqual([
      { appId: APP.celeste, catalog: { kind: "igdb", game: CELESTE }, statusId: "id-backlog", statusSince: TODAY, playtimeMinutes: 0 },
    ]);
    expect(plan.storeAccountId).toBe(ACCOUNT);
  });

  it("Compra nueva ya jugada", () => {
    const celeste = owned(APP.celeste, "Celeste", { playtimeMinutes: 120, recentMinutes: 120 });

    const plan = planNewSteamGames([celeste], matches({ [APP.celeste]: CELESTE }), syncState(), CONTEXT);

    expect(plan.games[0]).toEqual(expect.objectContaining({ statusId: "id-playing", playtimeMinutes: 120 }));
  });

  it("suma solo la copia de Steam a un juego que ya está desde Epic, sin cambiar su estado", () => {
    const state = syncState({
      library: [{ libraryGameId: "civ", igdbId: CIV6.igdbId, title: "Sid Meier's Civilization VI" }],
      copies: [],
    });

    const plan = planNewSteamGames([owned(APP.civ6, "Sid Meier's Civilization VI", { playtimeMinutes: 90 })], matches({ [APP.civ6]: CIV6 }), state, CONTEXT);

    expect(plan.games).toEqual([]);
    expect(plan.copies).toEqual([{ libraryGameId: "civ", appId: APP.civ6, playtimeMinutes: 90 }]);
  });

  it("adopta una copia de Steam cargada a mano sin appid", () => {
    const state = syncState({
      library: [{ libraryGameId: "celeste-game", igdbId: CELESTE.igdbId, title: "Celeste" }],
      copies: [steamCopy("manual", { libraryGameId: "celeste-game", kind: "free", storeAccountId: null })],
    });

    const plan = planNewSteamGames([owned(APP.celeste, "Celeste", { playtimeMinutes: 30 })], matches({ [APP.celeste]: CELESTE }), state, CONTEXT);

    expect(plan.adoptions).toEqual([{ copyId: "manual", appId: APP.celeste, playtimeMinutes: 30 }]);
    expect(plan.copies).toEqual([]);
  });

  it("no adopta una copia Familia: suma una copia propia al lado", () => {
    const state = syncState({
      library: [{ libraryGameId: "portal-game", igdbId: 72, title: "Portal 2" }],
      copies: [steamCopy("family", { libraryGameId: "portal-game", kind: "family", storeAccountId: null })],
    });

    const plan = planNewSteamGames([owned(APP.portal2, "Portal 2")], matches({ [APP.portal2]: igdbGame(72, "Portal 2") }), state, CONTEXT);

    expect(plan.adoptions).toEqual([]);
    expect(plan.copies).toEqual([{ libraryGameId: "portal-game", appId: APP.portal2, playtimeMinutes: 0 }]);
  });

  it("no suma otra copia a un juego que ya tiene una copia propia de Steam", () => {
    const state = syncState({
      library: [{ libraryGameId: "celeste-game", igdbId: CELESTE.igdbId, title: "Celeste" }],
      copies: [steamCopy("other", { libraryGameId: "celeste-game", storeGameId: "999999" })],
    });

    const plan = planNewSteamGames([owned(APP.celeste, "Celeste")], matches({ [APP.celeste]: CELESTE }), state, CONTEXT);

    expect(plan).toEqual(expect.objectContaining({ games: [], adoptions: [], copies: [] }));
    expect(plan.historyAppIds).toEqual([APP.celeste]);
  });

  it("saltea lo que no es un juego, con su fila de historia", () => {
    const demo = owned(APP.homicipherDemo, "Homicipher: Demo");

    const plan = planNewSteamGames([demo], matches({}), syncState(), CONTEXT);

    expect(plan.games).toEqual([]);
    expect(plan.historyAppIds).toEqual([APP.homicipherDemo]);
  });

  it("suma a mano, con el nombre de Steam, un juego que no cruzó con IGDB", () => {
    const game = owned("3241660", "R.E.P.O.");

    const plan = planNewSteamGames([game], matches({ "3241660": null }), syncState(), CONTEXT);

    expect(plan.games[0]).toEqual(expect.objectContaining({ catalog: { kind: "manual", title: "R.E.P.O." } }));
  });

  it("escribe una sola fila de historia por appid y crea una sola vez el juego de dos appids iguales", () => {
    const games = [owned(APP.celeste, "Celeste"), owned("1234", "Celeste Classic"), owned(APP.homicipherDemo, "Homicipher: Demo")];

    const plan = planNewSteamGames(games, matches({ [APP.celeste]: CELESTE, "1234": CELESTE }), syncState(), CONTEXT);

    expect(plan.games).toHaveLength(1);
    expect(plan.historyAppIds).toEqual([APP.celeste, "1234", APP.homicipherDemo]);
  });

  it("falla con un error con nombre si el usuario no tiene el estado Backlog", () => {
    const statuses = STATUSES.filter((status) => status.systemKey !== "backlog");

    const plan = () => planNewSteamGames([owned(APP.celeste, "Celeste")], matches({}), syncState(), { ...CONTEXT, statuses });

    expect(plan).toThrow(expect.objectContaining({ code: "STATUS_NOT_FOUND" }));
  });
});
