import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { clearRecentSearches, RECENT_SEARCHES_KEY, useRecentSearches } from "@/hooks/use-recent-searches";
import { type SignOutAction, useSignOut } from "@/hooks/use-sign-out";
import { logger } from "@/shared/logger";

const failure = { ok: false, error: { code: "SIGN_OUT_FAILED", message: "No pudimos cerrar la sesión." } } as const;

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useSignOut y el dispositivo", () => {
  it("Cerrar sesión: borra lo del dispositivo y después llama a la acción", async () => {
    const calls: string[] = [];
    const clearDevice = vi.fn(async () => {
      calls.push("borrar");
    });
    const action = vi.fn<SignOutAction>(async () => {
      calls.push("cerrar sesión");
      return failure;
    });
    const { result } = renderHook(() => useSignOut(action, clearDevice));

    act(() => result.current.signOut());

    await waitFor(() => expect(action).toHaveBeenCalledOnce());
    expect(calls).toEqual(["borrar", "cerrar sesión"]);
  });

  it("Búsquedas recientes al cerrar sesión", async () => {
    window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(["Hades"]));
    const recent = renderHook(() => useRecentSearches(""));
    const action = vi.fn<SignOutAction>(async () => failure);
    const { result } = renderHook(() => useSignOut(action, async () => undefined));

    act(() => result.current.signOut());

    await waitFor(() => expect(action).toHaveBeenCalledOnce());
    expect(window.localStorage.getItem(RECENT_SEARCHES_KEY)).toBeNull();
    expect(recent.result.current.recent).not.toContain("Hades");
  });

  it("si borrar la copia falla, borra las búsquedas, cierra sesión igual y lo anota en el logger", async () => {
    const warn = vi.spyOn(logger, "warn").mockImplementation(() => undefined);
    window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(["Hades"]));
    const action = vi.fn<SignOutAction>(async () => failure);
    const clearDevice = vi.fn(() => Promise.reject(new Error("IndexedDB no responde")));
    const { result } = renderHook(() => useSignOut(action, clearDevice));

    act(() => result.current.signOut());

    await waitFor(() => expect(action).toHaveBeenCalledOnce());
    expect(window.localStorage.getItem(RECENT_SEARCHES_KEY)).toBeNull();
    expect(warn).toHaveBeenCalledWith(expect.any(String), { error: expect.any(Error) });
  });
});

describe("clearRecentSearches", () => {
  it("no falla sin nada guardado", () => {
    const clear = () => clearRecentSearches();

    expect(clear).not.toThrow();
    expect(window.localStorage.getItem(RECENT_SEARCHES_KEY)).toBeNull();
  });
});
