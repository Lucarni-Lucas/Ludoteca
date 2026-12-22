import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { OfflineStore } from "@/device/offline-store";
import { notifyActionSaved } from "@/hooks/saved-actions";
import {
  type OfflineSnapshotDeps,
  SNAPSHOT_COALESCE_MS,
  SNAPSHOT_REFRESH_MIN_MS,
  useOfflineSnapshot,
} from "@/hooks/use-offline-snapshot";
import { useServerAction } from "@/hooks/use-server-action";
import type { OfflineSnapshot } from "@/model/device/snapshot";
import type { ActionResult } from "@/shared/action-result";
import { logger } from "@/shared/logger";

import { buildSnapshot } from "../device/device-fixtures";

const pathname = vi.hoisted(() => ({ current: "/library" }));

vi.mock("next/navigation", () => ({ usePathname: () => pathname.current }));

const MINUTE_MS = 60 * 1000;

function fakeStore(saved: OfflineSnapshot | null = null) {
  return {
    readSnapshot: vi.fn(() => Promise.resolve(saved)),
    saveSnapshot: vi.fn(() => Promise.resolve()),
    readGameDetail: vi.fn(() => Promise.resolve(null)),
    saveGameDetail: vi.fn(() => Promise.resolve()),
    clear: vi.fn(() => Promise.resolve()),
  } satisfies OfflineStore;
}

function deps(overrides: Partial<OfflineSnapshotDeps> = {}) {
  const snapshot = buildSnapshot();
  return {
    store: fakeStore(),
    fetchSnapshot: vi.fn((): Promise<ActionResult<OfflineSnapshot>> => Promise.resolve({ ok: true, data: snapshot })),
    isControlled: () => true,
    isStandalone: () => false,
    requestPersistent: vi.fn(() => Promise.resolve()),
    ...overrides,
  };
}

async function waitCoalesce() {
  await act(() => vi.advanceTimersByTimeAsync(SNAPSHOT_COALESCE_MS));
}

beforeEach(() => {
  vi.useFakeTimers();
  pathname.current = "/library";
  vi.spyOn(logger, "info").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("useOfflineSnapshot", () => {
  it("no descarga nada sin un service worker que controle la página", async () => {
    const options = deps({ isControlled: () => false });
    renderHook(() => useOfflineSnapshot(options));

    await waitCoalesce();

    expect(options.fetchSnapshot).not.toHaveBeenCalled();
    expect(options.store.readSnapshot).not.toHaveBeenCalled();
  });

  it("si la página quedó sin service worker, pide que la tome", () => {
    const options = deps({ isControlled: () => false, requestControl: vi.fn(() => Promise.resolve()) });

    renderHook(() => useOfflineSnapshot(options));

    expect(options.requestControl).toHaveBeenCalledOnce();
  });

  it("si el service worker no contesta, lo anota en el logger y la pantalla sigue", async () => {
    const error = new Error("sin registro");
    const options = deps({ isControlled: () => false, requestControl: () => Promise.reject(error) });
    renderHook(() => useOfflineSnapshot(options));

    await act(() => vi.advanceTimersByTimeAsync(0));

    expect(logger.info).toHaveBeenCalledWith("La página quedó sin service worker", { error });
  });

  it("descarga y guarda la copia al montar", async () => {
    const options = deps();
    const { result } = renderHook(() => useOfflineSnapshot(options));

    await waitCoalesce();

    expect(options.store.saveSnapshot).toHaveBeenCalledWith(buildSnapshot());
    expect(result.current.savedAt).toBe(buildSnapshot().savedAt);
  });

  it("devuelve la fecha de la copia que ya estaba guardada", async () => {
    const options = deps({ store: fakeStore(buildSnapshot({ savedAt: "2026-12-11T08:00:00.000Z" })) });
    const { result } = renderHook(() => useOfflineSnapshot(options));

    await act(() => vi.advanceTimersByTimeAsync(0));

    expect(result.current.savedAt).toBe("2026-12-11T08:00:00.000Z");
  });

  it("descarga al volver la conexión", async () => {
    const options = deps();
    renderHook(() => useOfflineSnapshot(options));
    await waitCoalesce();

    window.dispatchEvent(new Event("online"));
    await waitCoalesce();

    expect(options.fetchSnapshot).toHaveBeenCalledTimes(2);
  });

  it("descarga después de una acción que guardó", async () => {
    const options = deps();
    renderHook(() => useOfflineSnapshot(options));
    const action = renderHook(() => useServerAction(() => Promise.resolve<ActionResult<null>>({ ok: true, data: null })));
    await waitCoalesce();

    await act(() => action.result.current.run());
    await waitCoalesce();

    expect(options.fetchSnapshot).toHaveBeenCalledTimes(2);
  });

  it("una acción que falló no descarga", async () => {
    const options = deps();
    renderHook(() => useOfflineSnapshot(options));
    const action = renderHook(() =>
      useServerAction(() =>
        Promise.resolve<ActionResult<null>>({ ok: false, error: { code: "INTERNAL_ERROR", message: "Algo falló." } }),
      ),
    );
    await waitCoalesce();

    await act(() => action.result.current.run());
    await waitCoalesce();

    expect(options.fetchSnapshot).toHaveBeenCalledOnce();
  });

  it("tres causas juntas dan una sola descarga", async () => {
    const options = deps();
    renderHook(() => useOfflineSnapshot(options));

    window.dispatchEvent(new Event("online"));
    notifyActionSaved();
    await waitCoalesce();

    expect(options.fetchSnapshot).toHaveBeenCalledOnce();
  });

  it("al navegar a los 2 min no descarga y a los 6 min sí", async () => {
    const options = deps();
    const { rerender } = renderHook(() => useOfflineSnapshot(options));
    await waitCoalesce();

    await act(() => vi.advanceTimersByTimeAsync(2 * MINUTE_MS));
    pathname.current = "/check";
    rerender();
    await waitCoalesce();
    const afterTwoMinutes = vi.mocked(options.fetchSnapshot).mock.calls.length;
    await act(() => vi.advanceTimersByTimeAsync(SNAPSHOT_REFRESH_MIN_MS - 2 * MINUTE_MS + MINUTE_MS));
    pathname.current = "/library";
    rerender();
    await waitCoalesce();

    expect(afterTwoMinutes).toBe(1);
    expect(options.fetchSnapshot).toHaveBeenCalledTimes(2);
  });

  it("si la descarga falla queda la copia anterior", async () => {
    const options = deps({ fetchSnapshot: vi.fn(() => Promise.reject(new TypeError("Failed to fetch"))) });
    renderHook(() => useOfflineSnapshot(options));

    await waitCoalesce();

    expect(options.store.saveSnapshot).not.toHaveBeenCalled();
    expect(options.store.clear).not.toHaveBeenCalled();
  });

  it("si el servidor responde con un error no guarda nada", async () => {
    const options = deps({
      fetchSnapshot: vi.fn(() =>
        Promise.resolve<ActionResult<OfflineSnapshot>>({
          ok: false,
          error: { code: "DATABASE_UNAVAILABLE", message: "No pudimos guardar el cambio. Probá de nuevo." },
        }),
      ),
    });
    renderHook(() => useOfflineSnapshot(options));

    await waitCoalesce();

    expect(options.store.saveSnapshot).not.toHaveBeenCalled();
  });

  it("con la app instalada pide el almacenamiento persistente una sola vez aunque guarde otras copias", async () => {
    const options = deps({ isStandalone: () => true });
    renderHook(() => useOfflineSnapshot(options));
    await waitCoalesce();

    notifyActionSaved();
    await waitCoalesce();

    expect(options.fetchSnapshot).toHaveBeenCalledTimes(2);
    expect(options.requestPersistent).toHaveBeenCalledOnce();
  });

  it("en una pestaña común no pide el almacenamiento persistente", async () => {
    const options = deps({ isStandalone: () => false });
    renderHook(() => useOfflineSnapshot(options));

    await waitCoalesce();

    expect(options.store.saveSnapshot).toHaveBeenCalled();
    expect(options.requestPersistent).not.toHaveBeenCalled();
  });

  it("deja de escuchar al desmontar", async () => {
    const options = deps();
    const { unmount } = renderHook(() => useOfflineSnapshot(options));
    await waitCoalesce();
    unmount();

    notifyActionSaved();
    window.dispatchEvent(new Event("online"));
    await waitCoalesce();

    expect(options.fetchSnapshot).toHaveBeenCalledOnce();
  });
});
