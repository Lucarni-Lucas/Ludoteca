import { GAME_PASS_SLUG, KNOWN_STORE_NAMES, STEAM_SLUG, type Store, storeSlug } from "@/model/store/store";

/** Lo que la base sabe de cada tienda del usuario; lo cuenta el repositorio, no se guarda. */
export type StoreSummary = Readonly<{
  storeId: string;
  /** Juegos distintos con alguna copia vigente en la tienda, sin los ocultos. */
  visibleGames: number;
  /** Alguna copia vigente, también de un juego oculto. Los grupos no lo usan: deciden por `visibleGames` (§19). */
  hasCurrentCopies: boolean;
  /** El día de la copia importada más nueva; vacío si todas se cargaron a mano. */
  lastImportedOn: string | null;
}>;

/** Una copia, con lo justo para contar por tienda: la lee el repositorio, la cuenta `summarizeStores`. */
export type StoreCopyRow = Readonly<{
  storeId: string;
  libraryGameId: string;
  hidden: boolean;
  current: boolean;
  imported: boolean;
  /** El día en que se creó la copia, en la zona horaria de la app. */
  createdOn: string;
}>;

/** Lo que devuelve el repositorio: el instante se pasa a día con el reloj de la app, en el servicio. */
export type StoreCopyRecord = Omit<StoreCopyRow, "createdOn"> & Readonly<{ createdAt: string }>;

function summaryOf(storeId: string, rows: readonly StoreCopyRow[]): StoreSummary {
  const current = rows.filter((row) => row.current);
  const imported = current.filter((row) => row.imported).map((row) => row.createdOn);

  return {
    storeId,
    visibleGames: new Set(current.filter((row) => !row.hidden).map((row) => row.libraryGameId)).size,
    hasCurrentCopies: current.length > 0,
    // Los días AAAA-MM-DD se comparan como texto: el mayor es el más nuevo.
    lastImportedOn: imported.reduce<string | null>((latest, day) => (latest === null || day > latest ? day : latest), null),
  };
}

/** Por tienda: juegos visibles con copias vigentes, si tiene alguna vigente y el día de la última importada. */
export function summarizeStores(rows: readonly StoreCopyRow[]): readonly StoreSummary[] {
  const byStore = Map.groupBy(rows, (row) => row.storeId);
  return [...byStore].map(([storeId, storeRows]) => summaryOf(storeId, storeRows));
}

export type StoreVia = "account" | "import" | "manual";

export type StoreAction = "sync" | "reimport" | "add";

/** La fuente de Importar que abre «Importar de nuevo»: Steam tiene la suya; las demás llegan por Playnite. */
export type ReimportSource = "steam" | "playnite";

export type StoreCard = Readonly<{
  store: Store;
  via: StoreVia;
  games: number;
  lastImportedOn: string | null;
  action: StoreAction;
  reimportSource: ReimportSource;
}>;

export type StoresOverview = Readonly<{
  synced: readonly StoreCard[];
  loaded: readonly StoreCard[];
  notConnected: readonly Store[];
}>;

const KNOWN_SLUGS: readonly string[] = KNOWN_STORE_NAMES.map(storeSlug);

function viaOf(summary: StoreSummary): StoreVia {
  return summary.lastImportedOn === null ? "manual" : "import";
}

const ACTION_OF: Readonly<Record<StoreVia, StoreAction>> = { account: "sync", import: "reimport", manual: "add" };

function cardOf(store: Store, summary: StoreSummary | undefined, via: StoreVia): StoreCard {
  return {
    store,
    via,
    games: summary?.visibleGames ?? 0,
    lastImportedOn: summary?.lastImportedOn ?? null,
    action: ACTION_OF[via],
    reimportSource: store.slug === STEAM_SLUG ? "steam" : "playnite",
  };
}

function knownPosition(store: Store): number {
  return KNOWN_SLUGS.indexOf(store.slug);
}

/**
 * Los tres grupos de Tiendas (spec «Tiendas agrupadas por cómo se cargan»). Steam conectada se sincroniza sola
 * aunque no tenga juegos; las demás con algún juego visible se importaron o se cargaron a mano, las conocidas sin
 * juegos visibles quedan sin conectar y las propias sin juegos visibles no aparecen. Game Pass no va en ninguno: se
 * maneja en Suscripciones.
 */
export function buildStoresOverview(
  stores: readonly Store[],
  summaries: readonly StoreSummary[],
  steamConnected: boolean,
): StoresOverview {
  const byStore = new Map(summaries.map((summary) => [summary.storeId, summary]));
  const listed = stores.filter((store) => store.slug !== GAME_PASS_SLUG);
  const isSynced = (store: Store) => steamConnected && store.slug === STEAM_SLUG;
  // Un juego oculto no cuenta: una tienda con todo oculto no se muestra como importada (spec «Tiendas agrupadas…»).
  const hasVisibleGames = (store: Store) => (byStore.get(store.id)?.visibleGames ?? 0) > 0;

  const synced = listed.filter(isSynced).map((store) => cardOf(store, byStore.get(store.id), "account"));
  const loaded = listed
    .filter((store) => !isSynced(store) && hasVisibleGames(store))
    .map((store) => {
      const summary = byStore.get(store.id);
      return cardOf(store, summary, summary ? viaOf(summary) : "manual");
    });
  const notConnected = listed
    .filter((store) => !isSynced(store) && !hasVisibleGames(store) && knownPosition(store) >= 0)
    .toSorted((a, b) => knownPosition(a) - knownPosition(b));

  return { synced, loaded, notConnected };
}
