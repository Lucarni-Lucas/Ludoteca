import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ConnectivityProvider, useConnectivity } from "@/hooks/use-connectivity";
import type { ConnectivityMode } from "@/model/device/offline-screen";

const SAVED_AT = "2026-12-12T10:00:00.000Z";
const TWO_HOURS_LATER = new Date("2026-12-12T12:00:00.000Z");

function setOnline(online: boolean) {
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(online);
}

function wrapper(savedAt: string | null, mode?: ConnectivityMode) {
  return function Wrapper({ children }: Readonly<{ children: ReactNode }>) {
    return (
      <ConnectivityProvider savedAt={savedAt} mode={mode}>
        {children}
      </ConnectivityProvider>
    );
  };
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("useConnectivity", () => {
  it("con conexión se puede guardar", () => {
    setOnline(true);

    const { result } = renderHook(() => useConnectivity(), { wrapper: wrapper(SAVED_AT) });

    expect(result.current).toMatchObject({ mode: "online", canSave: true });
  });

  it("pasa a sin conexión con el evento offline y vuelve con online", () => {
    setOnline(true);
    const { result } = renderHook(() => useConnectivity(), { wrapper: wrapper(SAVED_AT) });

    setOnline(false);
    act(() => {
      window.dispatchEvent(new Event("offline"));
    });
    const offline = result.current;
    setOnline(true);
    act(() => {
      window.dispatchEvent(new Event("online"));
    });

    expect(offline).toMatchObject({ mode: "offline", canSave: false });
    expect(result.current).toMatchObject({ mode: "online", canSave: true });
  });

  it("dice qué tan viejos son los datos de la copia", () => {
    vi.useFakeTimers({ now: TWO_HOURS_LATER });
    setOnline(false);

    const { result } = renderHook(() => useConnectivity(), { wrapper: wrapper(SAVED_AT) });

    expect(result.current.age).toEqual({ unit: "hours", count: 2 });
  });

  it("recalcula la edad de los datos cada minuto mientras no hay conexión: de 59 min pasa a 1 h", () => {
    vi.useFakeTimers({ now: new Date("2026-12-12T10:59:30.000Z") });
    setOnline(false);
    const { result } = renderHook(() => useConnectivity(), { wrapper: wrapper(SAVED_AT) });

    act(() => {
      vi.advanceTimersByTime(60_000);
    });

    expect(result.current.age).toEqual({ unit: "hours", count: 1 });
  });

  it("sin copia no tiene edad", () => {
    setOnline(false);

    const { result } = renderHook(() => useConnectivity(), { wrapper: wrapper(null) });

    expect(result.current.age).toBeNull();
  });

  it("la página sin conexión fija el modo aunque el navegador diga que hay señal", () => {
    setOnline(true);

    const { result } = renderHook(() => useConnectivity(), { wrapper: wrapper(SAVED_AT, "slow") });

    expect(result.current).toMatchObject({ mode: "slow", canSave: false });
  });

  it("fuera de un proveedor todo sigue como con conexión", () => {
    const { result } = renderHook(() => useConnectivity());

    expect(result.current).toMatchObject({ mode: "online", canSave: true });
  });
});
