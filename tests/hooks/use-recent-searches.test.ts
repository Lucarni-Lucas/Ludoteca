import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { RECENT_SEARCH_DELAY_MS, RECENT_SEARCHES_KEY, useRecentSearches } from "@/hooks/use-recent-searches";
import { logger } from "@/shared/logger";

function stored(): unknown {
  return JSON.parse(window.localStorage.getItem(RECENT_SEARCHES_KEY) ?? "null");
}

describe("useRecentSearches", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("lee las búsquedas guardadas en el dispositivo", () => {
    window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(["Frostpunk", "Portal 2"]));

    const { result } = renderHook(() => useRecentSearches(""));

    expect(result.current.recent).toEqual(["Frostpunk", "Portal 2"]);
  });

  it("guarda una búsqueda al pasar 1 s sin escribir y no antes", () => {
    const { result } = renderHook(() => useRecentSearches("frostpunk"));

    act(() => vi.advanceTimersByTime(RECENT_SEARCH_DELAY_MS - 1));
    const before = stored();
    act(() => vi.advanceTimersByTime(1));

    expect(before).toBeNull();
    expect(result.current.recent).toEqual(["frostpunk"]);
  });

  it("no guarda lo que se escribió en el medio", () => {
    const { result, rerender } = renderHook(({ query }) => useRecentSearches(query), {
      initialProps: { query: "fro" },
    });

    rerender({ query: "frostpunk" });
    act(() => vi.advanceTimersByTime(RECENT_SEARCH_DELAY_MS));

    expect(result.current.recent).toEqual(["frostpunk"]);
  });

  it("Enter la guarda enseguida", () => {
    const { result } = renderHook(() => useRecentSearches("hades"));

    act(() => result.current.remember("hades"));

    expect(stored()).toEqual(["hades"]);
    expect(result.current.recent).toEqual(["hades"]);
  });

  it("descarta un valor guardado que no es una lista de textos y lo registra", () => {
    const warn = vi.spyOn(logger, "warn").mockImplementation(() => undefined);
    window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify({ hades: true }));

    const { result } = renderHook(() => useRecentSearches(""));

    expect(result.current.recent).toEqual([]);
    expect(warn).toHaveBeenCalled();
  });

  it("descarta un valor guardado que no es JSON y lo registra", () => {
    const warn = vi.spyOn(logger, "warn").mockImplementation(() => undefined);
    window.localStorage.setItem(RECENT_SEARCHES_KEY, "{roto");

    const { result } = renderHook(() => useRecentSearches(""));

    expect(result.current.recent).toEqual([]);
    expect(warn).toHaveBeenCalled();
  });
});
