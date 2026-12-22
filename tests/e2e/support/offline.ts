import { expect, type Page } from "@playwright/test";

const DATABASE_NAME = "ludoteca-offline";

/** Lo que la app tiene guardado en IndexedDB, sin crear la base si todavía no existe. */
export async function readStored(page: Page, store: "snapshot" | "game-details", key: string): Promise<unknown> {
  return page.evaluate(
    async ({ databaseName, storeName, recordKey }) => {
      const databases = await indexedDB.databases();

      if (!databases.some((database) => database.name === databaseName)) {
        return null;
      }

      return new Promise((resolve) => {
        const open = indexedDB.open(databaseName);
        open.onerror = () => resolve(null);
        open.onsuccess = () => {
          const database = open.result;
          const request = database.transaction(storeName).objectStore(storeName).get(recordKey);
          request.onsuccess = () => {
            database.close();
            resolve(request.result ?? null);
          };
          request.onerror = () => {
            database.close();
            resolve(null);
          };
        };
      });
    },
    { databaseName: DATABASE_NAME, storeName: store, recordKey: key },
  );
}

/** La fecha de la copia guardada en el dispositivo, o `null` si no hay ninguna. */
export async function storedSavedAt(page: Page): Promise<string | null> {
  const snapshot = (await readStored(page, "snapshot", "current")) as { savedAt?: string } | null;
  return snapshot?.savedAt ?? null;
}

/** Espera a que el service worker controle la página: sin él no hay lectura sin conexión. */
export async function waitForServiceWorker(page: Page): Promise<void> {
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
}

/** Abre la biblioteca con conexión y espera a que la copia nueva quede guardada en el dispositivo. */
export async function saveOfflineCopy(page: Page): Promise<void> {
  // La fecha de la copia es la del servidor, que corre en esta misma PC: una posterior a este momento es nueva.
  const openedAt = Date.now();
  await page.goto("/library");
  await waitForServiceWorker(page);

  await expect
    .poll(async () => Date.parse((await storedSavedAt(page)) ?? "1970-01-01T00:00:00.000Z"), { timeout: 15_000 })
    .toBeGreaterThanOrEqual(openedAt);
}

/**
 * Mueve el reloj de la página: la copia guardada «hace» ese tiempo. Los temporizadores siguen andando, así que
 * la prueba de reconexión y la descarga de la copia funcionan como siempre.
 */
export async function advanceClock(page: Page, hours: number): Promise<void> {
  const millisecondsPerHour = 60 * 60 * 1000;
  await page.clock.setFixedTime(Date.now() + hours * millisecondsPerHour);
}

export async function goOffline(page: Page): Promise<void> {
  await page.context().setOffline(true);
}

export async function goOnline(page: Page): Promise<void> {
  await page.context().setOffline(false);
}
