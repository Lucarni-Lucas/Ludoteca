"use client";

import { useState } from "react";

import {
  dismissSyncNoticeAction,
  disconnectSteamAction,
  leaveFamilyAction,
  markMissingLostAction,
  syncSteamAction,
  undoLeaveFamilyAction,
} from "@/app/(app)/stores/actions";
import type { LostReason } from "@/model/copy/copy";
import type { SteamSyncResult } from "@/model/store/steam-sync";
import type { FamilyExit, StoresView } from "@/service/store/store-service";
import type { ActionResult } from "@/shared/action-result";

export type StoresBusy = "sync" | "disconnect" | "dismiss" | "family" | "lost" | null;

/**
 * El estado de Tiendas y sus acciones. Cada acción devuelve la pantalla ya actualizada; lo que se dice en el aviso
 * flotante lo decide la pantalla, que tiene los textos.
 */
export function useStores(initial: StoresView) {
  const [view, setView] = useState(initial);
  const [busy, setBusy] = useState<StoresBusy>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [leftFamily, setLeftFamily] = useState<FamilyExit | null>(null);

  async function run<T>(kind: Exclude<StoresBusy, null>, action: () => Promise<ActionResult<T>>, viewOf: (data: T) => StoresView) {
    setBusy(kind);
    setErrorMessage(null);
    const result = await action();
    setBusy(null);

    if (!result.ok) {
      setErrorMessage(result.error.message);
      return null;
    }

    setView(viewOf(result.data));
    return result.data;
  }

  return {
    view,
    busy,
    errorMessage,
    leftFamily,
    clearError: () => setErrorMessage(null),

    /** El resultado, o el mensaje del error si la acción falló (la base, no Steam: eso es un resultado). */
    async sync(): Promise<SteamSyncResult | Readonly<{ kind: "error"; message: string }>> {
      setBusy("sync");
      const outcome = await syncSteamAction();
      setBusy(null);

      if (!outcome.ok) {
        return { kind: "error", message: outcome.error.message };
      }

      setView(outcome.data.view);
      return outcome.data.result;
    },

    async disconnect(): Promise<boolean> {
      return (await run("disconnect", disconnectSteamAction, (data) => data)) !== null;
    },

    async dismissNotice(): Promise<boolean> {
      return (await run("dismiss", dismissSyncNoticeAction, (data) => data)) !== null;
    },

    async leaveFamily(): Promise<boolean> {
      const outcome = await run("family", leaveFamilyAction, (data) => data.view);
      // Sin copias que salieran no hay nada para deshacer.
      setLeftFamily(outcome && outcome.exit.copyIds.length > 0 ? outcome.exit : null);
      return outcome !== null;
    },

    async undoLeaveFamily(): Promise<boolean> {
      if (!leftFamily) {
        return false;
      }

      const done = (await run("family", () => undoLeaveFamilyAction([...leftFamily.copyIds]), (data) => data)) !== null;

      if (done) {
        setLeftFamily(null);
      }

      return done;
    },

    async markLost(copyId: string, reason: LostReason, lostAt: string): Promise<boolean> {
      return (await run("lost", () => markMissingLostAction(copyId, reason, lostAt), (data) => data)) !== null;
    },
  };
}
