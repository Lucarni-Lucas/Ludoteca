import { afterEach, describe, expect, it, vi } from "vitest";

import { requestPersistentStorage } from "@/device/persistent-storage";
import { logger } from "@/shared/logger";

function fakeStorage({ persisted = false, granted = true }: { persisted?: boolean; granted?: boolean } = {}) {
  return {
    persisted: vi.fn(() => Promise.resolve(persisted)),
    persist: vi.fn(() => Promise.resolve(granted)),
  };
}

function asStorageManager(storage: ReturnType<typeof fakeStorage>): StorageManager {
  return storage as unknown as StorageManager;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("requestPersistentStorage", () => {
  it("pide almacenamiento persistente si todavía no lo es", async () => {
    const storage = fakeStorage({ persisted: false });

    await requestPersistentStorage(asStorageManager(storage));

    expect(storage.persist).toHaveBeenCalledOnce();
  });

  it("no lo pide si ya es persistente", async () => {
    const storage = fakeStorage({ persisted: true });

    await requestPersistentStorage(asStorageManager(storage));

    expect(storage.persist).not.toHaveBeenCalled();
  });

  it("no hace nada si el navegador no tiene la API", async () => {
    const info = vi.spyOn(logger, "info").mockImplementation(() => undefined);

    await requestPersistentStorage(undefined);

    expect(info).not.toHaveBeenCalled();
  });

  it("lo anota en el logger, sin lanzar, si el navegador dice que no", async () => {
    const info = vi.spyOn(logger, "info").mockImplementation(() => undefined);
    const storage = fakeStorage({ granted: false });

    await requestPersistentStorage(asStorageManager(storage));

    expect(info).toHaveBeenCalledOnce();
  });

  it("lo anota en el logger, sin lanzar, si pedirlo falla", async () => {
    const warn = vi.spyOn(logger, "warn").mockImplementation(() => undefined);
    const storage = fakeStorage();
    storage.persist.mockRejectedValue(new Error("SecurityError"));

    await requestPersistentStorage(asStorageManager(storage));

    expect(warn).toHaveBeenCalledWith(expect.any(String), { error: expect.any(Error) });
  });
});
