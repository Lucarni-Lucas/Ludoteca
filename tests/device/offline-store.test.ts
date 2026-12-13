import { IDBFactory } from "fake-indexeddb";
import { describe, expect, it } from "vitest";

import { createOfflineStore } from "@/device/offline-store";
import { SNAPSHOT_VERSION } from "@/model/device/snapshot";

import { buildSnapshot, HADES_ID, hadesDetail } from "./device-fixtures";

// Cada test con su propia base: no comparten estado.
function newStore() {
  return createOfflineStore(new IDBFactory());
}

describe("createOfflineStore", () => {
  it("devuelve la copia guardada igual que como se guardó", async () => {
    const store = newStore();
    const snapshot = buildSnapshot();
    await store.saveSnapshot(snapshot);

    const saved = await store.readSnapshot();

    expect(saved).toEqual(snapshot);
  });

  it("no tiene copia si nunca se guardó", async () => {
    const store = newStore();

    const saved = await store.readSnapshot();

    expect(saved).toBeNull();
  });

  it("devuelve la ficha guardada igual que como se guardó", async () => {
    const store = newStore();
    const detail = hadesDetail();
    await store.saveGameDetail(detail);

    const saved = await store.readGameDetail(HADES_ID);

    expect(saved).toEqual(detail);
  });

  it("no tiene ficha de un juego que nunca se abrió", async () => {
    const store = newStore();

    const saved = await store.readGameDetail(HADES_ID);

    expect(saved).toBeNull();
  });

  it("al guardar la copia de otra cuenta borra la copia y las fichas de la anterior", async () => {
    const store = newStore();
    await store.saveSnapshot(buildSnapshot({ userId: "usuario-a" }));
    await store.saveGameDetail(hadesDetail());
    const otherAccount = buildSnapshot({ userId: "usuario-b", games: [] });

    await store.saveSnapshot(otherAccount);

    expect(await store.readSnapshot()).toEqual(otherAccount);
    expect(await store.readGameDetail(HADES_ID)).toBeNull();
  });

  it("al guardar otra copia de la misma cuenta mantiene las fichas", async () => {
    const store = newStore();
    await store.saveSnapshot(buildSnapshot());
    await store.saveGameDetail(hadesDetail());

    await store.saveSnapshot(buildSnapshot({ savedAt: "2026-12-12T12:00:00.000Z" }));

    expect(await store.readGameDetail(HADES_ID)).toEqual(hadesDetail());
  });

  it("lee como vacía una copia guardada con otra versión", async () => {
    const store = newStore();

    await store.saveSnapshot(buildSnapshot({ version: SNAPSHOT_VERSION + 1 }));

    expect(await store.readSnapshot()).toBeNull();
  });

  it("guardar una ficha dos veces deja la última", async () => {
    const store = newStore();
    await store.saveGameDetail(hadesDetail({ review: "Primera" }));

    await store.saveGameDetail(hadesDetail({ review: "Segunda" }));

    expect(await store.readGameDetail(HADES_ID)).toMatchObject({ review: "Segunda" });
  });

  it("borrar deja todo vacío", async () => {
    const store = newStore();
    await store.saveSnapshot(buildSnapshot());
    await store.saveGameDetail(hadesDetail());

    await store.clear();

    expect(await store.readSnapshot()).toBeNull();
    expect(await store.readGameDetail(HADES_ID)).toBeNull();
  });
});
