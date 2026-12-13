import { type GameDetail, type OfflineSnapshot, ownerChanged, usableSnapshot } from "@/model/device/snapshot";

// IndexedDB y no localStorage: la biblioteca con copias y los diarios pueden pasar los 5 MB (`08` design.md §6).
const DATABASE_NAME = "ludoteca-offline";
const DATABASE_VERSION = 1;
const SNAPSHOT_STORE = "snapshot";
const DETAIL_STORE = "game-details";
const SNAPSHOT_KEY = "current";

/** La copia de la biblioteca y las fichas abiertas, en el dispositivo. La reciben los hooks por parámetro. */
export type OfflineStore = Readonly<{
  /** La copia, o `null` si no hay o es de otra versión. */
  readSnapshot(): Promise<OfflineSnapshot | null>;
  /** Si la copia es de otra cuenta, antes borra la anterior y sus fichas. */
  saveSnapshot(snapshot: OfflineSnapshot): Promise<void>;
  readGameDetail(gameId: string): Promise<GameDetail | null>;
  saveGameDetail(detail: GameDetail): Promise<void>;
  clear(): Promise<void>;
}>;

function settle<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB rechazó el pedido"));
  });
}

function completion(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("IndexedDB canceló la transacción"));
    transaction.onabort = () => reject(transaction.error ?? new Error("IndexedDB canceló la transacción"));
  });
}

function open(factory: IDBFactory | undefined): Promise<IDBDatabase> {
  // Se lee recién acá: crear la tienda no puede fallar donde no hay IndexedDB (el servidor, jsdom).
  const request = (factory ?? indexedDB).open(DATABASE_NAME, DATABASE_VERSION);

  request.onupgradeneeded = () => {
    request.result.createObjectStore(SNAPSHOT_STORE);
    request.result.createObjectStore(DETAIL_STORE, { keyPath: "gameId" });
  };

  return settle(request);
}

type Work<T> = (transaction: IDBTransaction) => Promise<T>;

/** Abre, hace el trabajo en una transacción y cierra: una conexión abierta trabaría el borrado al cerrar sesión. */
async function inTransaction<T>(factory: IDBFactory | undefined, mode: IDBTransactionMode, work: Work<T>): Promise<T> {
  const database = await open(factory);

  try {
    const transaction = database.transaction([SNAPSHOT_STORE, DETAIL_STORE], mode);
    const done = completion(transaction);
    const result = await work(transaction);
    await done;
    return result;
  } finally {
    database.close();
  }
}

export function createOfflineStore(factory?: IDBFactory): OfflineStore {
  return {
    readSnapshot: () =>
      inTransaction(factory, "readonly", async (transaction) => {
        const saved = await settle<OfflineSnapshot | undefined>(transaction.objectStore(SNAPSHOT_STORE).get(SNAPSHOT_KEY));
        return usableSnapshot(saved);
      }),

    saveSnapshot: (snapshot) =>
      inTransaction(factory, "readwrite", async (transaction) => {
        const snapshots = transaction.objectStore(SNAPSHOT_STORE);
        const saved = await settle<OfflineSnapshot | undefined>(snapshots.get(SNAPSHOT_KEY));

        if (ownerChanged(saved ?? null, snapshot)) {
          await settle(transaction.objectStore(DETAIL_STORE).clear());
        }

        await settle(snapshots.put(snapshot, SNAPSHOT_KEY));
      }),

    readGameDetail: (gameId) =>
      inTransaction(factory, "readonly", async (transaction) => {
        const detail = await settle<GameDetail | undefined>(transaction.objectStore(DETAIL_STORE).get(gameId));
        return detail ?? null;
      }),

    saveGameDetail: (detail) =>
      inTransaction(factory, "readwrite", async (transaction) => {
        await settle(transaction.objectStore(DETAIL_STORE).put(detail));
      }),

    clear: () =>
      inTransaction(factory, "readwrite", async (transaction) => {
        await Promise.all([
          settle(transaction.objectStore(SNAPSHOT_STORE).clear()),
          settle(transaction.objectStore(DETAIL_STORE).clear()),
        ]);
      }),
  };
}
