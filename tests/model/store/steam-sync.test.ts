import { describe, expect, it } from "vitest";

import { planSteamSync } from "@/model/store/steam-sync";

import { ACCOUNT, APP, OTHER_ACCOUNT, owned, steamCopy, syncState, TODAY } from "./steam-sync-fixtures";

const CONTEXT = { accountId: ACCOUNT, today: TODAY, initialLoadDone: true };

describe("planSteamSync", () => {
  it("Horas nuevas", () => {
    const state = syncState({ copies: [steamCopy("hades", { storeGameId: APP.hades })] });
    const account = [owned(APP.hades, "Hades", { playtimeMinutes: 600 + 180 })];

    const plan = planSteamSync(account, state, CONTEXT);

    expect(plan.updates).toEqual([{ copyId: "hades", playtimeMinutes: 780, storeAccountId: ACCOUNT }]);
  });

  it("Tipo cambiado a mano", () => {
    const state = syncState({ copies: [steamCopy("tf2", { storeGameId: APP.tf2, kind: "free" })] });
    const account = [owned(APP.tf2, "Team Fortress 2", { playtimeMinutes: 1200 })];

    const plan = planSteamSync(account, state, CONTEXT);

    // El plan solo trae horas y cuenta: no hay forma de que cambie el tipo.
    expect(plan.updates).toEqual([{ copyId: "tf2", playtimeMinutes: 1200, storeAccountId: ACCOUNT }]);
    expect(plan.newGames).toEqual([]);
  });

  it("Reembolso", () => {
    const state = syncState({ copies: [steamCopy("elden", { storeGameId: APP.eldenRing })] });
    const account = [owned(APP.hades, "Hades")];

    const plan = planSteamSync(account, state, CONTEXT);

    expect(plan.missing).toEqual(["elden"]);
    expect(plan.missingSince).toBe(TODAY);
  });

  it("Juego que el usuario sacó", () => {
    const state = syncState({ historyAppIds: [APP.hollowKnight, APP.celeste, APP.civ6] });
    const account = [owned(APP.hollowKnight, "Hollow Knight"), owned(APP.celeste, "Celeste"), owned(APP.civ6, "Sid Meier's Civilization VI")];

    const plan = planSteamSync(account, state, CONTEXT);

    expect(plan.newGames).toEqual([]);
  });

  it("Juego prestado", () => {
    const state = syncState({ copies: [steamCopy("portal", { kind: "family", storeGameId: null, storeAccountId: null })] });
    const account = [owned(APP.hades, "Hades")];

    const plan = planSteamSync(account, state, CONTEXT);

    expect(plan.updates).toEqual([]);
    expect(plan.missing).toEqual([]);
  });

  it("no toca las horas de una copia Familia con appid que no está en la cuenta ni avisa que falta", () => {
    const state = syncState({ copies: [steamCopy("portal", { kind: "family", storeGameId: APP.portal2 })] });
    const account = [owned(APP.hades, "Hades")];

    const plan = planSteamSync(account, state, CONTEXT);

    expect(plan).toEqual(expect.objectContaining({ updates: [], missing: [] }));
  });

  it("no toca una copia de otra cuenta, ni aunque falte", () => {
    const state = syncState({
      copies: [
        steamCopy("hades", { storeGameId: APP.hades, storeAccountId: OTHER_ACCOUNT }),
        steamCopy("elden", { storeGameId: APP.eldenRing, storeAccountId: OTHER_ACCOUNT }),
      ],
    });
    const account = [owned(APP.hades, "Hades", { playtimeMinutes: 900 })];

    const plan = planSteamSync(account, state, CONTEXT);

    expect(plan.updates).toEqual([]);
    expect(plan.missing).toEqual([]);
    expect(plan.newGames).toEqual([]);
  });

  it("le pone la cuenta a una copia sin cuenta que aparece, y no avisa por una sin cuenta que falta", () => {
    const state = syncState({
      copies: [
        steamCopy("hades", { storeGameId: APP.hades, storeAccountId: null }),
        steamCopy("elden", { storeGameId: APP.eldenRing, storeAccountId: null }),
      ],
    });
    const account = [owned(APP.hades, "Hades", { playtimeMinutes: 60 })];

    const plan = planSteamSync(account, state, CONTEXT);

    expect(plan.updates).toEqual([{ copyId: "hades", playtimeMinutes: 60, storeAccountId: ACCOUNT }]);
    expect(plan.missing).toEqual([]);
  });

  it("una copia que vuelve a aparecer se actualiza, y con eso deja de faltar", () => {
    const state = syncState({ copies: [steamCopy("elden", { storeGameId: APP.eldenRing, missingSince: "2026-11-20" })] });
    const account = [owned(APP.eldenRing, "Elden Ring", { playtimeMinutes: 3000 })];

    const plan = planSteamSync(account, state, CONTEXT);

    expect(plan.updates).toEqual([{ copyId: "elden", playtimeMinutes: 3000, storeAccountId: ACCOUNT }]);
    expect(plan.missing).toEqual([]);
  });

  it("no vuelve a marcar como faltante una copia que ya faltaba", () => {
    const state = syncState({ copies: [steamCopy("elden", { storeGameId: APP.eldenRing, missingSince: "2026-11-20" })] });

    const plan = planSteamSync([], state, CONTEXT);

    expect(plan.missing).toEqual([]);
  });

  it("no toca una copia «Ya no lo tengo», y su appid tampoco es nuevo", () => {
    const state = syncState({ copies: [steamCopy("elden", { storeGameId: APP.eldenRing, lostAt: "2026-11-01" })] });
    const account = [owned(APP.eldenRing, "Elden Ring", { playtimeMinutes: 3000 })];

    const plan = planSteamSync(account, state, CONTEXT);

    expect(plan.updates).toEqual([]);
    expect(plan.newGames).toEqual([]);
  });

  it("no suma un appid que el usuario está revisando en Importar", () => {
    const state = syncState({ openReviewAppIds: [APP.celeste] });
    const account = [owned(APP.celeste, "Celeste")];

    const plan = planSteamSync(account, state, CONTEXT);

    expect(plan.newGames).toEqual([]);
  });

  it("sin la carga inicial no suma juegos, pero actualiza las horas", () => {
    const state = syncState({ copies: [steamCopy("hades", { storeGameId: APP.hades })] });
    const account = [owned(APP.hades, "Hades", { playtimeMinutes: 100 }), owned(APP.celeste, "Celeste")];

    const plan = planSteamSync(account, state, { ...CONTEXT, initialLoadDone: false });

    expect(plan.newGames).toEqual([]);
    expect(plan.updates).toHaveLength(1);
  });

  it("da como nuevo un appid que no está en ninguna copia, ni en la historia, ni en la revisión", () => {
    const state = syncState({ copies: [steamCopy("hades", { storeGameId: APP.hades })], historyAppIds: [APP.hades] });
    const celeste = owned(APP.celeste, "Celeste");

    const plan = planSteamSync([owned(APP.hades, "Hades"), celeste], state, CONTEXT);

    expect(plan.newGames).toEqual([celeste]);
  });

  it("señala un appid de la cuenta que ya es una copia Familia", () => {
    const state = syncState({ copies: [steamCopy("portal", { kind: "family", storeGameId: APP.portal2 })] });

    const plan = planSteamSync([owned(APP.portal2, "Portal 2")], state, CONTEXT);

    expect(plan.familyConflicts).toEqual([APP.portal2]);
    expect(plan.newGames).toEqual([]);
  });
});

describe("planSteamSync, lo que no cambió", () => {
  it("no escribe una copia con las mismas horas, de la misma cuenta y que no faltaba", () => {
    const state = syncState({ copies: [steamCopy("hades", { storeGameId: APP.hades, playtimeMinutes: 780 })] });

    const plan = planSteamSync([owned(APP.hades, "Hades", { playtimeMinutes: 780 })], state, CONTEXT);

    expect(plan.updates).toEqual([]);
  });
});
