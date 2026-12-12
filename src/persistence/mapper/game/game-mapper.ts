import type { Copy } from "@/model/copy/copy";
import type { CatalogGameData, IgdbGameData } from "@/model/game/catalog";
import type { Abandonment, LibraryGame } from "@/model/game/library-game";
import type { PriceSeen } from "@/model/game/price-seen";
import type { Status } from "@/model/status/status";
import type { catalogGame } from "@/persistence/sql/game/catalog-game";
import type { libraryGame } from "@/persistence/sql/game/library-game";

type LibraryRow = typeof libraryGame.$inferSelect;
type CatalogRow = typeof catalogGame.$inferSelect;
type NewCatalogRow = typeof catalogGame.$inferInsert;

export type GameRow = Readonly<{
  library: LibraryRow;
  catalog: CatalogRow;
}>;

/** Lo que sale del diario de cada juego (`07` design.md §3). */
export type JournalFacts = Readonly<{ sessionMinutes?: number; abandonment?: Abandonment }>;

export function toLibraryGame(
  { library, catalog }: GameRow,
  status: Status,
  copies: readonly Copy[],
  pricesSeen: readonly PriceSeen[] = [],
  journal: JournalFacts = {},
): LibraryGame {
  return {
    id: library.id,
    catalogGameId: catalog.id,
    igdbId: catalog.igdbId,
    source: catalog.source,
    title: catalog.title,
    year: catalog.year,
    developer: catalog.developer,
    pageUrl: catalog.pageUrl,
    catalog: {
      estimatedHours: catalog.estimatedHours,
      endless: catalog.endless,
      coverUrl: catalog.coverUrl,
    },
    corrections: {
      estimatedHours: library.estimatedHours,
      endless: library.endless,
      coverUrl: library.coverUrl,
    },
    status,
    statusSince: library.statusSince,
    score: library.score,
    hidden: library.hidden,
    manualPlayedMinutes: library.playedMinutesManual,
    addedAt: library.createdAt.toISOString(),
    copies,
    // Solo aparece si vino de una importación: los juegos de siempre conservan su forma.
    ...(library.hltbHours === null ? {} : { hltbHours: library.hltbHours }),
    // Igual que la duración de HowLongToBeat: solo aparece si la tiene.
    ...(library.hundredPercent ? { hundredPercent: true } : {}),
    // Solo si IGDB trajo alguno: vacío o todavía sin pedir es lo mismo para quien busca.
    ...(catalog.alternativeNames?.length ? { alternativeNames: catalog.alternativeNames } : {}),
    // Prendido es lo de siempre: solo aparece si el usuario lo apagó.
    ...(library.warnDuplicate ? {} : { warnDuplicate: false }),
    ...(pricesSeen.length > 0 ? { pricesSeen } : {}),
    ...(library.review === null ? {} : { review: library.review }),
    // Vacío y `[]` son lo mismo: «sin etiquetas» (`07` design.md §3).
    ...(library.tags?.length ? { tags: library.tags } : {}),
    // Solo si hay sesiones: un juego sin diario conserva su forma de siempre.
    ...(journal.sessionMinutes === undefined ? {} : { sessionMinutes: journal.sessionMinutes }),
    ...(journal.abandonment === undefined ? {} : { abandonment: journal.abandonment }),
  };
}

function toCatalogData(data: CatalogGameData) {
  return {
    title: data.title,
    year: data.year,
    developer: data.developer,
    coverUrl: data.coverUrl,
    pageUrl: data.pageUrl,
    estimatedHours: data.estimatedHours,
    endless: data.endless,
  };
}

/** Una lista vacía es «IGDB no tiene ninguno»: así el relleno no vuelve a pedirlos (`06` design.md §7). */
function toAlternativeNames(data: IgdbGameData): string[] {
  return [...(data.alternativeNames ?? [])];
}

export function toIgdbCatalogRow(data: IgdbGameData): NewCatalogRow {
  return { ...toCatalogData(data), igdbId: data.igdbId, source: "igdb", alternativeNames: toAlternativeNames(data) };
}

export function toManualCatalogRow(ownerId: string, data: CatalogGameData): NewCatalogRow {
  return { ...toCatalogData(data), ownerId, source: "manual" };
}

export function toCatalogUpdate(data: IgdbGameData) {
  return { ...toCatalogData(data), alternativeNames: toAlternativeNames(data) };
}
