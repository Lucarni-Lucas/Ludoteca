import type { SteamCardView } from "@/model/store/steam-sync";
import { KNOWN_STORE_NAMES, type Store, storeSlug } from "@/model/store/store";
import { buildStoresOverview, type StoreSummary } from "@/model/store/stores-overview";
import type { StoresView } from "@/service/store/store-service";

export const KNOWN: readonly Store[] = KNOWN_STORE_NAMES.map((name) => ({ id: `id-${storeSlug(name)}`, name, slug: storeSlug(name) }));

export function storeNamed(name: string): Store {
  return KNOWN.find((store) => store.name === name) ?? KNOWN[0];
}

export function summary(name: string, values: Partial<StoreSummary> = {}): StoreSummary {
  return { storeId: storeNamed(name).id, visibleGames: 1, hasCurrentCopies: true, lastImportedOn: null, ...values };
}

export function steamCard(values: Partial<SteamCardView> = {}): SteamCardView {
  return {
    lastSynced: { kind: "hours", value: 2 },
    initialLoadDone: true,
    failure: null,
    notices: { newGames: [], newCopies: [] },
    missing: [],
    ...values,
  };
}

/** Steam conectada con 480 juegos, Epic importado y un juego de itch.io a mano, como el escenario de la spec. */
export function storesView(values: Partial<StoresView> = {}, steam: SteamCardView | null = steamCard()): StoresView {
  const summaries = [
    summary("Steam", { visibleGames: 480, lastImportedOn: "2026-11-12" }),
    summary("Epic Games", { visibleGames: 211, lastImportedOn: "2026-11-12" }),
    summary("itch.io"),
  ];

  return {
    overview: buildStoresOverview(KNOWN, summaries, steam !== null),
    steam,
    family: { games: 0, shownTitles: [], moreCount: 0 },
    ...values,
  };
}
