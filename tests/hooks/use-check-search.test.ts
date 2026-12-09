import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useCheckSearch } from "@/hooks/use-check-search";

import { buildGame } from "../model/game/library-fixtures";

const GAMES = [buildGame({ id: "civ", title: "Civilization VI" }), buildGame({ id: "hades", title: "Hades" })];

describe("useCheckSearch", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/check");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("el texto inicial sale de ?q=", () => {
    const { result } = renderHook(() => useCheckSearch(GAMES, "civ"));

    expect(result.current.query).toBe("civ");
    expect(result.current.search).toEqual({ kind: "results", results: [GAMES[0]] });
  });

  it("cambiar el texto actualiza la URL sin sumar historia", () => {
    const pushState = vi.spyOn(window.history, "pushState");
    const historyLength = window.history.length;
    const { result } = renderHook(() => useCheckSearch(GAMES, ""));

    act(() => result.current.setQuery("Hades II"));

    expect(window.location.search).toBe("?q=Hades+II");
    expect(window.history).toHaveLength(historyLength);
    expect(pushState).not.toHaveBeenCalled();
  });

  it("borrar el texto saca ?q= de la URL", () => {
    window.history.replaceState(null, "", "/check?q=civ");
    const { result } = renderHook(() => useCheckSearch(GAMES, "civ"));

    act(() => result.current.setQuery(""));

    expect(window.location.search).toBe("");
    expect(result.current.search).toEqual({ kind: "tooShort" });
  });

  it("calcula los resultados con lo que se escribe", () => {
    const { result } = renderHook(() => useCheckSearch(GAMES, ""));

    act(() => result.current.setQuery("had"));

    expect(result.current.search).toEqual({ kind: "results", results: [GAMES[1]] });
  });
});
