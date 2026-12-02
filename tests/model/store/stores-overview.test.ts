import { describe, expect, it } from "vitest";

import { KNOWN_STORE_NAMES, type Store, storeSlug } from "@/model/store/store";
import { buildStoresOverview, type StoreSummary } from "@/model/store/stores-overview";

// Ordenadas por nombre, como las devuelve el repositorio.
const KNOWN: readonly Store[] = KNOWN_STORE_NAMES.map((name, index) => ({ id: `s${index}`, name, slug: storeSlug(name) })).toSorted(
  (a, b) => a.name.localeCompare(b.name),
);

function storeNamed(name: string): Store {
  const found = KNOWN.find((store) => store.name === name);

  if (!found) {
    throw new Error(`Falta la tienda ${name} en el test`);
  }

  return found;
}

function summary(name: string, values: Partial<StoreSummary> = {}): StoreSummary {
  return { storeId: storeNamed(name).id, visibleGames: 1, hasCurrentCopies: true, lastImportedOn: null, ...values };
}

const namesOf = (stores: readonly { name: string }[]) => stores.map((store) => store.name);

describe("buildStoresOverview", () => {
  it("Usuario con Steam, Epic e itch.io", () => {
    const summaries = [
      summary("Steam", { visibleGames: 480, lastImportedOn: "2026-11-12" }),
      summary("Epic Games", { visibleGames: 211, lastImportedOn: "2026-11-12" }),
      summary("itch.io"),
    ];

    const overview = buildStoresOverview(KNOWN, summaries, true);

    expect(namesOf(overview.synced.map((card) => card.store))).toEqual(["Steam"]);
    expect(namesOf(overview.loaded.map((card) => card.store))).toEqual(["Epic Games", "itch.io"]);
    expect(namesOf(overview.notConnected)).toEqual([
      "GOG",
      "Microsoft Store",
      "Nintendo Switch",
      "PlayStation",
      "EA app",
      "Ubisoft Connect",
      "Battle.net",
      "Amazon Games",
    ]);
  });

  it("Tarjeta de Epic", () => {
    const summaries = [summary("Epic Games", { visibleGames: 211, lastImportedOn: "2026-11-12" })];

    const overview = buildStoresOverview(KNOWN, summaries, false);

    expect(overview.loaded[0]).toEqual({
      store: storeNamed("Epic Games"),
      via: "import",
      games: 211,
      lastImportedOn: "2026-11-12",
      action: "reimport",
      reimportSource: "playnite",
    });
  });

  it("deja Steam conectada en «Se sincronizan solas» aunque no tenga juegos", () => {
    const summaries: StoreSummary[] = [];

    const overview = buildStoresOverview(KNOWN, summaries, true);

    expect(overview.synced).toEqual([
      expect.objectContaining({ store: storeNamed("Steam"), via: "account", games: 0, action: "sync" }),
    ]);
    expect(namesOf(overview.notConnected)).not.toContain("Steam");
  });

  it("lleva Steam sin conectar y con copias a «Importadas o a mano», con su propia fuente", () => {
    const summaries = [summary("Steam", { visibleGames: 6, lastImportedOn: "2026-11-12" })];

    const overview = buildStoresOverview(KNOWN, summaries, false);

    expect(overview.synced).toEqual([]);
    expect(overview.loaded).toEqual([expect.objectContaining({ via: "import", action: "reimport", reimportSource: "steam" })]);
  });

  it("muestra una tienda propia con copias y no una propia sin copias", () => {
    const humble: Store = { id: "own-1", name: "Humble Store", slug: "humble-store" };
    const gamersGate: Store = { id: "own-2", name: "GamersGate", slug: "gamersgate" };
    const summaries: StoreSummary[] = [{ storeId: humble.id, visibleGames: 2, hasCurrentCopies: true, lastImportedOn: null }];

    const overview = buildStoresOverview([...KNOWN, humble, gamersGate], summaries, false);

    expect(overview.loaded).toEqual([expect.objectContaining({ store: humble, via: "manual", action: "add" })]);
    expect(namesOf(overview.notConnected)).not.toContain("GamersGate");
  });

  it("deja en «Sin conectar» una tienda que solo tiene copias «Ya no lo tengo»", () => {
    const summaries = [summary("GOG", { visibleGames: 0, hasCurrentCopies: false })];

    const overview = buildStoresOverview(KNOWN, summaries, false);

    expect(overview.loaded).toEqual([]);
    expect(namesOf(overview.notConnected)).toContain("GOG");
  });

  it("no muestra Game Pass en ningún grupo, aunque tenga copias", () => {
    const summaries = [summary("Game Pass", { visibleGames: 12 })];

    const overview = buildStoresOverview(KNOWN, summaries, false);

    const all = [...overview.synced.map((card) => card.store), ...overview.loaded.map((card) => card.store), ...overview.notConnected];
    expect(namesOf(all)).not.toContain("Game Pass");
  });

  it("toma como importada una tienda con copias importadas y a mano", () => {
    const summaries = [summary("GOG", { visibleGames: 3, lastImportedOn: "2026-11-12" })];

    const overview = buildStoresOverview(KNOWN, summaries, false);

    expect(overview.loaded[0]).toEqual(expect.objectContaining({ via: "import", action: "reimport" }));
  });

  it("Tienda con todos sus juegos ocultos", () => {
    const xbox: Store = { id: "own-xbox", name: "Xbox", slug: "xbox" };
    const summaries = [
      { storeId: xbox.id, visibleGames: 0, hasCurrentCopies: true, lastImportedOn: "2026-11-26" },
      summary("Epic Games", { visibleGames: 0, hasCurrentCopies: true, lastImportedOn: "2026-11-26" }),
    ];

    const overview = buildStoresOverview([...KNOWN, xbox], summaries, false);

    expect(overview.loaded).toEqual([]);
    expect(namesOf(overview.notConnected)).toContain("Epic Games");
    expect(namesOf(overview.notConnected)).not.toContain("Xbox");
  });
});
