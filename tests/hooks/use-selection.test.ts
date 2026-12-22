import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useSelection } from "@/hooks/use-selection";

describe("useSelection", () => {
  it("elige y saca juegos de a uno", () => {
    const { result } = renderHook(() => useSelection());
    act(() => result.current.start());

    act(() => {
      result.current.toggle("a");
      result.current.toggle("b");
      result.current.toggle("a");
    });

    expect([...result.current.selectedIds]).toEqual(["b"]);
  });

  it("empieza sin nada elegido, aunque se haya tocado un juego justo después de cancelar", () => {
    const { result } = renderHook(() => useSelection());
    act(() => result.current.start());
    act(() => {
      result.current.stop();
      result.current.toggle("a");
    });

    act(() => result.current.start());

    expect(result.current.active).toBe(true);
    expect(result.current.selectedIds.size).toBe(0);
  });
});
