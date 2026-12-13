import { logger } from "@/shared/logger";

/**
 * Le pide al navegador que no borre la copia cuando le falta espacio (`08` design.md §6). Es una mejora y no
 * una condición: si no tiene la API, dice que no o falla, la copia sigue andando y solo queda anotado.
 */
export async function requestPersistentStorage(
  storage: StorageManager | undefined = globalThis.navigator?.storage,
): Promise<void> {
  if (!storage?.persist || !storage.persisted) {
    return;
  }

  try {
    if (await storage.persisted()) {
      return;
    }

    const granted = await storage.persist();

    if (!granted) {
      logger.info("El navegador no hizo persistente el almacenamiento de la copia");
    }
  } catch (error) {
    logger.warn("No se pudo pedir almacenamiento persistente para la copia", { error });
  }
}
