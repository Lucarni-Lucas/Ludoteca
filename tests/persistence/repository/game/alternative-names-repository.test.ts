import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import type { IgdbGameData } from "@/model/game/catalog";
import type { Status } from "@/model/status/status";
import {
  type AlternativeNamesRepository,
  createAlternativeNamesRepository,
} from "@/persistence/repository/game/alternative-names-repository";
import { catalogGame } from "@/persistence/sql/game/catalog-game";

import { createTestDatabase, type TestDatabase } from "../../pglite";
import { USER_A, USER_B } from "../users";
import { createRepositories, entry, igdbData, MANUAL_DATA, type Repositories, seedStatuses } from "./game-fixtures";

describe("createAlternativeNamesRepository", () => {
  let database: TestDatabase;
  let repositories: Repositories;
  let names: AlternativeNamesRepository;
  let statusesA: readonly Status[];
  let statusesB: readonly Status[];

  beforeEach(async () => {
    database = await createTestDatabase();
    repositories = createRepositories(database);
    names = createAlternativeNamesRepository(database.db);
    statusesA = await seedStatuses(repositories, USER_A);
    statusesB = await seedStatuses(repositories, USER_B);
  });

  afterEach(async () => {
    await database.client.close();
  });

  async function add(userId: string, data: IgdbGameData, statuses = statusesA): Promise<string> {
    const { gameId } = await repositories.games.addIgdbGame(userId, data, entry(statuses));
    return gameId;
  }

  /** Como quedaron los juegos que ya estaban antes de esta etapa: sin preguntarle a IGDB. */
  async function forgetNames(igdbId: number): Promise<void> {
    await database.db.update(catalogGame).set({ alternativeNames: null }).where(eq(catalogGame.igdbId, igdbId));
  }

  async function storedNames(igdbId: number) {
    const [row] = await database.db
      .select({ names: catalogGame.alternativeNames })
      .from(catalogGame)
      .where(eq(catalogGame.igdbId, igdbId));
    return row?.names;
  }

  describe("guardar al agregar", () => {
    it("agregar un juego de IGDB con nombres alternativos los guarda", async () => {
      const gameId = await add(USER_A, igdbData(1020, "Grand Theft Auto V", { alternativeNames: ["GTA V", "GTA 5"] }));

      const game = await repositories.games.findById(USER_A, gameId);

      expect(await storedNames(1020)).toEqual(["GTA V", "GTA 5"]);
      expect(game?.alternativeNames).toEqual(["GTA V", "GTA 5"]);
    });

    it("agregar un juego de IGDB sin nombres alternativos guarda la lista vacía", async () => {
      await add(USER_A, igdbData(1, "Hades"));

      const stored = await storedNames(1);

      expect(stored).toEqual([]);
    });

    it("«Actualizar datos» guarda los nombres alternativos que trae IGDB", async () => {
      const gameId = await add(USER_A, igdbData(1020, "Grand Theft Auto V"));
      const game = await repositories.games.findById(USER_A, gameId);

      await repositories.games.updateCatalogFromIgdb(
        game?.catalogGameId ?? "",
        igdbData(1020, "Grand Theft Auto V", { alternativeNames: ["GTA V"] }),
      );

      expect(await storedNames(1020)).toEqual(["GTA V"]);
    });
  });

  describe("listMissing", () => {
    it("trae los juegos de IGDB a los que les faltan los nombres alternativos", async () => {
      await add(USER_A, igdbData(1020, "Grand Theft Auto V"));
      await add(USER_A, igdbData(1, "Hades"));
      await forgetNames(1020);

      const missing = await names.listMissing(USER_A, 500);

      expect(missing).toEqual([1020]);
    });

    it("no trae juegos cargados a mano", async () => {
      await repositories.games.addManualGame(USER_A, MANUAL_DATA, entry(statusesA));

      const missing = await names.listMissing(USER_A, 500);

      expect(missing).toEqual([]);
    });

    it("respeta el límite", async () => {
      for (const igdbId of [1, 2, 3]) {
        await add(USER_A, igdbData(igdbId, `Juego ${igdbId}`));
        await forgetNames(igdbId);
      }

      const missing = await names.listMissing(USER_A, 2);

      expect(missing).toEqual([1, 2]);
    });

    it("el usuario A no ve los juegos del B", async () => {
      await add(USER_B, igdbData(1020, "Grand Theft Auto V"), statusesB);
      await forgetNames(1020);

      const missing = await names.listMissing(USER_A, 500);

      expect(missing).toEqual([]);
    });
  });

  describe("save", () => {
    it("guarda lo que vino y deja la lista vacía en lo que no vino", async () => {
      await add(USER_A, igdbData(1020, "Grand Theft Auto V"));
      await add(USER_A, igdbData(9999, "Borrado de IGDB"));
      await forgetNames(1020);
      await forgetNames(9999);

      await names.save(USER_A, [1020, 9999], [{ igdbId: 1020, names: ["GTA V"] }]);

      expect(await storedNames(1020)).toEqual(["GTA V"]);
      expect(await storedNames(9999)).toEqual([]);
      expect(await names.listMissing(USER_A, 500)).toEqual([]);
    });

    it("el usuario A no cambia los juegos que solo tiene el B", async () => {
      await add(USER_B, igdbData(1020, "Grand Theft Auto V"), statusesB);
      await forgetNames(1020);

      await names.save(USER_A, [1020], [{ igdbId: 1020, names: ["GTA V"] }]);

      expect(await storedNames(1020)).toBeNull();
    });
  });
});
