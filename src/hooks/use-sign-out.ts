"use client";

import { clearDeviceData } from "@/device/clear-device-data";
import { useRedirectingAction } from "@/hooks/use-redirecting-action";
import type { ActionFailure } from "@/shared/action-result";
import { logger } from "@/shared/logger";

import { clearRecentSearches } from "./use-recent-searches";

export type SignOutAction = () => Promise<ActionFailure>;

/**
 * Borra lo que la cuenta dejó en el dispositivo (`08` design.md §11). Nunca impide salir: si algo no se puede
 * borrar, queda anotado y la sesión se cierra igual.
 */
async function forgetDevice(clearDevice: () => Promise<void>): Promise<void> {
  try {
    clearRecentSearches();
  } catch (error) {
    logger.warn("No se pudieron borrar las búsquedas recientes al cerrar sesión", { error });
  }

  try {
    await clearDevice();
  } catch (error) {
    logger.warn("No se pudo borrar la copia del dispositivo al cerrar sesión", { error });
  }
}

export function useSignOut(action: SignOutAction, clearDevice: () => Promise<void> = clearDeviceData) {
  const { pending, errorMessage, run } = useRedirectingAction(async () => {
    await forgetDevice(clearDevice);
    return action();
  });

  return { pending, errorMessage, signOut: run };
}
