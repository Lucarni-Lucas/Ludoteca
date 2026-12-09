import { and, asc, eq, inArray, isNotNull, isNull } from "drizzle-orm";

import type { AlternativeNames } from "@/model/game/catalog";
import type { Database } from "@/persistence/db";
import { catalogGame } from "@/persistence/sql/game/catalog-game";
import { libraryGame } from "@/persistence/sql/game/library-game";

export type AlternativeNamesRepository = Readonly<{
  /** Los ids de IGDB de la biblioteca del usuario a los que todavía no se les pidieron los nombres alternativos. */
  listMissing(userId: string, limit: number): Promise<readonly number[]>;
  /** Guarda lo que vino y `[]` en lo pedido que IGDB no devolvió, para no volver a pedirlo. */
  save(userId: string, requested: readonly number[], found: readonly AlternativeNames[]): Promise<void>;
}>;

/** El catálogo es compartido: el usuario solo completa los juegos que tiene en su biblioteca. */
function catalogIdsOf(db: Database, userId: string) {
  return db.select({ id: libraryGame.catalogGameId }).from(libraryGame).where(eq(libraryGame.userId, userId));
}

export function createAlternativeNamesRepository(db: Database): AlternativeNamesRepository {
  return {
    async listMissing(userId, limit) {
      const rows = await db
        .selectDistinct({ igdbId: catalogGame.igdbId })
        .from(catalogGame)
        .innerJoin(libraryGame, eq(libraryGame.catalogGameId, catalogGame.id))
        .where(
          and(
            eq(libraryGame.userId, userId),
            eq(catalogGame.source, "igdb"),
            isNotNull(catalogGame.igdbId),
            isNull(catalogGame.alternativeNames),
          ),
        )
        .orderBy(asc(catalogGame.igdbId))
        .limit(limit);

      return rows.flatMap(({ igdbId }) => (igdbId === null ? [] : [igdbId]));
    },

    save(userId, requested, found) {
      const namesById = new Map(found.map(({ igdbId, names }) => [igdbId, names]));

      return db.transaction(async (tx) => {
        for (const igdbId of requested) {
          await tx
            .update(catalogGame)
            .set({ alternativeNames: [...(namesById.get(igdbId) ?? [])] })
            .where(
              and(
                eq(catalogGame.igdbId, igdbId),
                isNull(catalogGame.alternativeNames),
                inArray(catalogGame.id, catalogIdsOf(tx, userId)),
              ),
            );
        }
      });
    },
  };
}
