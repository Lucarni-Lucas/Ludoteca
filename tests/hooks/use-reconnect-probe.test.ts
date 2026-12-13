import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useReconnectProbe } from "@/hooks/use-reconnect-probe";

const OFFLINE_INTERVAL_MS = 30_000;
const SLOW_INTERVAL_MS = 10_000;

let online = false;
let visibility: DocumentVisibilityState = "visible";

function deps(answers: boolean) {
  return { probe: vi.fn(async () => answers), reload: vi.fn() };
}

async function advance(ms: number) {
  await act(() => vi.advanceTimersByTimeAsync(ms));
}

function fire(target: EventTarget, type: string) {
  act(() => {
    target.dispatchEvent(new Event(type));
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  online = false;
  visibility = "visible";
  vi.spyOn(navigator, "onLine", "get").mockImplementation(() => online);
  vi.spyOn(document, "visibilityState", "get").mockImplementation(() => visibility);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("useReconnectProbe", () => {
  it("Vuelve la señal: la prueba responde y la página se recarga", async () => {
    const options = deps(true);
    renderHook(() => useReconnectProbe(options));

    online = true;
    fire(window, "online");
    await advance(0);

    expect(options.probe).toHaveBeenCalledOnce();
    expect(options.reload).toHaveBeenCalledOnce();
  });

  it("si la prueba falla no recarga y vuelve a probar a los 30 s", async () => {
    const options = deps(false);
    renderHook(() => useReconnectProbe(options));

    await advance(OFFLINE_INTERVAL_MS);
    const afterFirst = options.probe.mock.calls.length;
    await advance(OFFLINE_INTERVAL_MS - 1);
    const beforeSecond = options.probe.mock.calls.length;
    await advance(1);

    expect(afterFirst).toBe(1);
    expect(beforeSecond).toBe(1);
    expect(options.probe).toHaveBeenCalledTimes(2);
    expect(options.reload).not.toHaveBeenCalled();
  });

  it("Página lenta: con señal el modo es slow, prueba a los 10 s y recarga cuando responde", async () => {
    online = true;
    const options = deps(true);
    const { result } = renderHook(() => useReconnectProbe(options));

    await advance(SLOW_INTERVAL_MS);

    expect(result.current).toBe("slow");
    expect(options.reload).toHaveBeenCalledOnce();
  });

  it("un evento offline en medio pasa a sin conexión y a probar cada 30 s", async () => {
    online = true;
    const options = deps(false);
    const { result } = renderHook(() => useReconnectProbe(options));

    online = false;
    fire(window, "offline");
    await advance(SLOW_INTERVAL_MS);
    const atTenSeconds = options.probe.mock.calls.length;
    await advance(OFFLINE_INTERVAL_MS - SLOW_INTERVAL_MS);

    expect(result.current).toBe("offline");
    expect(atTenSeconds).toBe(0);
    expect(options.probe).toHaveBeenCalledOnce();
  });

  it("con la pestaña oculta no prueba, y prueba al volver a ella", async () => {
    visibility = "hidden";
    const options = deps(false);
    renderHook(() => useReconnectProbe(options));

    await advance(3 * OFFLINE_INTERVAL_MS);
    const whileHidden = options.probe.mock.calls.length;
    visibility = "visible";
    fire(document, "visibilitychange");
    await advance(0);

    expect(whileHidden).toBe(0);
    expect(options.probe).toHaveBeenCalledOnce();
  });

  it("deja de probar al desmontar", async () => {
    const options = deps(false);
    const { unmount } = renderHook(() => useReconnectProbe(options));

    unmount();
    await advance(3 * OFFLINE_INTERVAL_MS);

    expect(options.probe).not.toHaveBeenCalled();
  });
});
