import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  type PushDeviceAccess,
  PushDeviceUnavailableError,
  PushKeyRejectedError,
  PushServiceFailedError,
} from "@/device/push-device";
import { usePushDevice } from "@/hooks/use-push-device";
import type { PushPermission } from "@/model/device/push-option";
import { logger } from "@/shared/logger";

const actions = vi.hoisted(() => ({
  savePushDeviceAction: vi.fn(),
  removePushDeviceAction: vi.fn(),
  sendTestNotificationAction: vi.fn(),
}));

vi.mock("@/app/(app)/settings/notices/actions", () => actions);

const CELU = { endpoint: "https://fcm.googleapis.com/fcm/send/celu", p256dh: "clave", auth: "secreto" };

function fakeAccess(initial: { permission?: PushPermission; current?: typeof CELU | null; answer?: PushPermission } = {}) {
  let permission = initial.permission ?? "default";
  let current = initial.current ?? null;

  const access: PushDeviceAccess & { requestPermission: ReturnType<typeof vi.fn> } = {
    supported: true,
    permission: () => permission,
    requestPermission: vi.fn(async () => {
      permission = initial.answer ?? "granted";
      return permission;
    }),
    current: async () => current,
    subscribe: vi.fn(async () => {
      current = CELU;
      return CELU;
    }),
    unsubscribe: vi.fn(async () => {
      const endpoint = current?.endpoint ?? null;
      current = null;
      return endpoint;
    }),
  };
  return access;
}

describe("usePushDevice", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    actions.savePushDeviceAction.mockResolvedValue({ ok: true, data: { publicKey: "clave-publica", deviceCount: 1 } });
    actions.removePushDeviceAction.mockResolvedValue({ ok: true, data: { publicKey: "clave-publica", deviceCount: 0 } });
    actions.sendTestNotificationAction.mockResolvedValue({ ok: true, data: undefined });
  });

  it("al montar no pide permiso", async () => {
    const access = fakeAccess();
    const { result } = renderHook(() => usePushDevice({ publicKey: "clave-publica", deviceCount: 0, access }));

    await waitFor(() => expect(result.current.option).toBe("off"));

    expect(access.requestPermission).not.toHaveBeenCalled();
  });

  it("Activar en el celu", async () => {
    const access = fakeAccess();
    const { result } = renderHook(() => usePushDevice({ publicKey: "clave-publica", deviceCount: 0, access }));
    await waitFor(() => expect(result.current.option).toBe("off"));

    const outcome = await act(() => result.current.activate());

    expect(outcome).toEqual({ kind: "activated" });
    expect(access.subscribe).toHaveBeenCalledWith("clave-publica");
    expect(actions.savePushDeviceAction).toHaveBeenCalledWith(CELU);
    expect(result.current.option).toBe("on");
    expect(result.current.deviceCount).toBe(1);
  });

  it("Permiso negado", async () => {
    const access = fakeAccess({ answer: "denied" });
    const { result } = renderHook(() => usePushDevice({ publicKey: "clave-publica", deviceCount: 0, access }));
    await waitFor(() => expect(result.current.option).toBe("off"));

    const outcome = await act(() => result.current.activate());

    expect(outcome).toEqual({ kind: "denied" });
    expect(result.current.option).toBe("denied");
    expect(actions.savePushDeviceAction).not.toHaveBeenCalled();
  });

  it("Desactivar en un dispositivo", async () => {
    const access = fakeAccess({ permission: "granted", current: CELU });
    const { result } = renderHook(() => usePushDevice({ publicKey: "clave-publica", deviceCount: 1, access }));
    await waitFor(() => expect(result.current.option).toBe("on"));

    const outcome = await act(() => result.current.deactivate());

    expect(outcome).toEqual({ kind: "deactivated" });
    expect(actions.removePushDeviceAction).toHaveBeenCalledWith(CELU.endpoint);
    expect(result.current.option).toBe("off");
    expect(result.current.deviceCount).toBe(0);
  });

  it("vuelve a guardar al abrir la suscripción que ya tenía el navegador", async () => {
    const access = fakeAccess({ permission: "granted", current: CELU });

    renderHook(() => usePushDevice({ publicKey: "clave-publica", deviceCount: 0, access }));

    await waitFor(() => expect(actions.savePushDeviceAction).toHaveBeenCalledWith(CELU));
  });

  it("Notificación de prueba", async () => {
    const access = fakeAccess({ permission: "granted", current: CELU });
    const { result } = renderHook(() => usePushDevice({ publicKey: "clave-publica", deviceCount: 1, access }));
    await waitFor(() => expect(result.current.option).toBe("on"));

    const outcome = await act(() => result.current.sendTest());

    expect(outcome).toEqual({ kind: "testSent" });
    expect(actions.sendTestNotificationAction).toHaveBeenCalledWith(CELU.endpoint);
  });

  it("sin clave pública dice que no está configurado", async () => {
    const access = fakeAccess();
    const { result } = renderHook(() => usePushDevice({ publicKey: null, deviceCount: 0, access }));

    await waitFor(() => expect(result.current.option).toBe("notConfigured"));
  });

  it("una falla del navegador termina en error, sin dejar el botón trabado", async () => {
    const access = { ...fakeAccess(), subscribe: vi.fn(async () => Promise.reject(new Error("sin service worker"))) };
    const { result } = renderHook(() => usePushDevice({ publicKey: "clave-publica", deviceCount: 0, access }));
    await waitFor(() => expect(result.current.option).toBe("off"));

    const outcome = await act(() => result.current.activate());

    expect(outcome).toEqual({ kind: "error", message: null });
    expect(result.current.busy).toBeNull();
  });
});

describe("usePushDevice cuando falla el navegador", () => {
  beforeEach(() => {
    vi.spyOn(logger, "error").mockImplementation(() => undefined);
    vi.spyOn(logger, "warn").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    { what: "el service worker no estuvo listo a tiempo", failure: new PushDeviceUnavailableError(), kind: "notReady" },
    { what: "el navegador rechazó la clave pública", failure: new PushKeyRejectedError(new DOMException("clave inválida", "InvalidAccessError")), kind: "keyRejected" },
    { what: "falló el servicio de notificaciones", failure: new PushServiceFailedError(new DOMException("push service error", "AbortError")), kind: "serviceFailed" },
  ])("si $what, lo dice con su propio resultado y lo registra", async ({ failure, kind }) => {
    const access = { ...fakeAccess(), subscribe: vi.fn(async () => Promise.reject(failure)) };
    const { result } = renderHook(() => usePushDevice({ publicKey: "clave-publica", deviceCount: 0, access }));
    await waitFor(() => expect(result.current.option).toBe("off"));

    const outcome = await act(() => result.current.activate());

    expect(outcome).toEqual({ kind });
    expect(logger.error).toHaveBeenCalledWith(expect.any(String), { action: "activate", error: failure });
    expect(result.current.busy).toBeNull();
  });

  it("con la clave rechazada, el detalle del navegador va al log y no al resultado", async () => {
    const failure = new PushKeyRejectedError(new DOMException("The provided applicationServerKey is not valid.", "InvalidAccessError"));
    const access = { ...fakeAccess(), subscribe: vi.fn(async () => Promise.reject(failure)) };
    const { result } = renderHook(() => usePushDevice({ publicKey: "clave-publica", deviceCount: 0, access }));
    await waitFor(() => expect(result.current.option).toBe("off"));

    const outcome = await act(() => result.current.activate());

    expect(outcome).toEqual({ kind: "keyRejected" });
    expect(logger.error).toHaveBeenCalledWith(expect.any(String), {
      action: "activate",
      error: expect.objectContaining({ message: expect.stringContaining("InvalidAccessError: The provided applicationServerKey is not valid.") }),
    });
  });

  it("registra también una falla que no reconoce, y la deja como error sin texto propio", async () => {
    const failure = new Error("algo raro");
    const access = { ...fakeAccess({ current: CELU, permission: "granted" }), unsubscribe: vi.fn(async () => Promise.reject(failure)) };
    const { result } = renderHook(() => usePushDevice({ publicKey: "clave-publica", deviceCount: 1, access }));
    await waitFor(() => expect(result.current.option).toBe("on"));

    const outcome = await act(() => result.current.deactivate());

    expect(outcome).toEqual({ kind: "error", message: null });
    expect(logger.error).toHaveBeenCalledWith(expect.any(String), { action: "deactivate", error: failure });
  });

  it("si al abrir no puede leer la suscripción, lo registra y ofrece activarlos", async () => {
    const failure = new PushDeviceUnavailableError();
    const access = { ...fakeAccess(), current: vi.fn(async () => Promise.reject(failure)) };

    const { result } = renderHook(() => usePushDevice({ publicKey: "clave-publica", deviceCount: 0, access }));

    await waitFor(() => expect(result.current.option).toBe("off"));
    expect(logger.warn).toHaveBeenCalledWith(expect.any(String), { error: failure });
  });
});
