import { IDBFactory } from "fake-indexeddb";
import { describe, expect, it, vi } from "vitest";

import { clearDeviceData } from "@/device/clear-device-data";
import { createOfflineStore } from "@/device/offline-store";

import { buildSnapshot, HADES_ID, hadesDetail } from "./device-fixtures";

function fakeCaches() {
  return { delete: vi.fn(() => Promise.resolve(true)) };
}

describe("clearDeviceData", () => {
  it("borra la copia, las fichas y las dos cachés de portadas", async () => {
    const store = createOfflineStore(new IDBFactory());
    await store.saveSnapshot(buildSnapshot());
    await store.saveGameDetail(hadesDetail());
    const caches = fakeCaches();

    await clearDeviceData({ store, caches: caches as unknown as CacheStorage });

    expect(await store.readSnapshot()).toBeNull();
    expect(await store.readGameDetail(HADES_ID)).toBeNull();
    expect(caches.delete).toHaveBeenCalledWith("covers");
    expect(caches.delete).toHaveBeenCalledWith("covers-other");
  });

  it("borra la copia aunque el navegador no tenga Cache Storage", async () => {
    const store = createOfflineStore(new IDBFactory());
    await store.saveSnapshot(buildSnapshot());

    await clearDeviceData({ store, caches: undefined });

    expect(await store.readSnapshot()).toBeNull();
  });
});
