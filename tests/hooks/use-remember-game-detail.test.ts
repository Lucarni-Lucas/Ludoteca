import { renderHook, waitFor } from "@testing-library/react";
import { IDBFactory } from "fake-indexeddb";
import { describe, expect, it, vi } from "vitest";

import { createOfflineStore } from "@/device/offline-store";
import { useRememberGameDetail } from "@/hooks/use-remember-game-detail";

import { logEntry } from "../components/journal/journal-fixtures";
import { HADES_ID } from "../device/device-fixtures";

const FIRST_SESSION = logEntry({ id: "sesión-1", note: "Llegué a Elysium" });
const NEW_SESSION = logEntry({ id: "sesión-2", note: "Vencí a Hades" });
const REVIEW = "Cada muerte suma algo.";

function deps(online = true) {
  return { store: createOfflineStore(new IDBFactory()), isOnline: () => online, isControlled: () => true };
}

describe("useRememberGameDetail", () => {
  it("al abrir la ficha de Hades guarda su diario y su reseña", async () => {
    const options = deps();

    renderHook(() => useRememberGameDetail({ gameId: HADES_ID, journal: [FIRST_SESSION], review: REVIEW }, options));

    await waitFor(async () =>
      expect(await options.store.readGameDetail(HADES_ID)).toMatchObject({ journal: [FIRST_SESSION], review: REVIEW }),
    );
  });

  it("guardar una entrada nueva en el diario actualiza lo guardado", async () => {
    const options = deps();
    const { rerender } = renderHook(
      ({ journal }) => useRememberGameDetail({ gameId: HADES_ID, journal, review: REVIEW }, options),
      { initialProps: { journal: [FIRST_SESSION] } },
    );

    rerender({ journal: [NEW_SESSION, FIRST_SESSION] });

    await waitFor(async () =>
      expect(await options.store.readGameDetail(HADES_ID)).toMatchObject({ journal: [NEW_SESSION, FIRST_SESSION] }),
    );
  });

  it("sin conexión no escribe nada", async () => {
    const options = deps(false);
    const save = vi.spyOn(options.store, "saveGameDetail");

    renderHook(() => useRememberGameDetail({ gameId: HADES_ID, journal: [FIRST_SESSION], review: REVIEW }, options));

    expect(save).not.toHaveBeenCalled();
    expect(await options.store.readGameDetail(HADES_ID)).toBeNull();
  });

  it("sin service worker que controle la página no escribe nada", async () => {
    const options = { ...deps(), isControlled: () => false };
    const save = vi.spyOn(options.store, "saveGameDetail");

    renderHook(() => useRememberGameDetail({ gameId: HADES_ID, journal: [FIRST_SESSION], review: REVIEW }, options));

    expect(save).not.toHaveBeenCalled();
  });
});
