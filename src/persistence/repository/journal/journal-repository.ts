import { and, asc, desc, eq, inArray, isNotNull, type SQL, sum } from "drizzle-orm";

import { GameNotFoundError } from "@/model/game/errors";
import type { Abandonment } from "@/model/game/library-game";
import { JournalEntryNotFoundError } from "@/model/journal/errors";
import type {
  AbandonNote,
  JournalEntry,
  JournalName,
  LastStatusChange,
  ValidLog,
} from "@/model/journal/journal-entry";
import { ABANDONED_KEY } from "@/model/status/status";
import type { Database } from "@/persistence/db";
import { toJournalEntry, toJournalName, toLogValues, toNewLogRow } from "@/persistence/mapper/journal/journal-mapper";
import { libraryGame } from "@/persistence/sql/game/library-game";
import { journalEntry } from "@/persistence/sql/journal/journal-entry";
import { journalEntryReason } from "@/persistence/sql/journal/journal-entry-reason";
import { reason } from "@/persistence/sql/status/reason";
import { status } from "@/persistence/sql/status/status";

export type JournalRepository = Readonly<{
  /** Lo anotado y los cambios de estado, como los ordena `sortJournal`. Vacío si el juego no es del usuario. */
  listForGame(userId: string, gameId: string): Promise<readonly JournalEntry[]>;
  addLog(userId: string, gameId: string, value: ValidLog): Promise<void>;
  /** Solo lo anotado: un cambio de estado no se edita. */
  updateLog(userId: string, entryId: string, value: ValidLog): Promise<void>;
  /**
   * Lo anotado o un cambio de estado, con sus motivos (`07` design.md §4). No toca el juego: su estado y desde
   * cuándo está en él siguen igual.
   */
  removeEntry(userId: string, entryId: string): Promise<void>;
  /** El último cambio de estado del juego, o vacío si no tiene ninguno. */
  findLastStatusChange(userId: string, gameId: string): Promise<LastStatusChange | null>;
  /** La nota y los motivos de un abandono, juntos: reemplazan lo que hubiera en ese cambio de estado. */
  annotateAbandon(userId: string, entryId: string, value: AbandonNote): Promise<void>;
}>;

/** Los motivos de cada entrada, también los quitados: el diario los sigue nombrando. */
async function reasonsByEntry(db: Database, userId: string, entryIds: readonly string[]) {
  const byEntry = new Map<string, JournalName[]>();

  if (entryIds.length === 0) {
    return byEntry;
  }

  const rows = await db
    .select({ entryId: journalEntryReason.journalEntryId, name: reason.name, systemKey: reason.systemKey })
    .from(journalEntryReason)
    .innerJoin(reason, eq(journalEntryReason.reasonId, reason.id))
    .where(and(eq(journalEntryReason.userId, userId), inArray(journalEntryReason.journalEntryId, [...entryIds])))
    .orderBy(asc(reason.position), asc(reason.createdAt));

  for (const row of rows) {
    const list = byEntry.get(row.entryId) ?? [];
    list.push(toJournalName(row.name, row.systemKey));
    byEntry.set(row.entryId, list);
  }

  return byEntry;
}

/** La suma de las sesiones de cada juego: solo lo anotado con tiempo. Quien llama filtra por usuario. */
export function selectSessionMinutes(db: Database, where: SQL | undefined) {
  return db
    .select({ gameId: journalEntry.libraryGameId, minutes: sum(journalEntry.durationMinutes).mapWith(Number) })
    .from(journalEntry)
    .where(and(where, eq(journalEntry.kind, "log"), isNotNull(journalEntry.durationMinutes)))
    .groupBy(journalEntry.libraryGameId);
}

export function sessionMinutesForUser(db: Database, userId: string) {
  return selectSessionMinutes(db, eq(journalEntry.userId, userId));
}

export function sessionMinutesForGame(db: Database, userId: string, gameId: string) {
  return selectSessionMinutes(db, and(eq(journalEntry.userId, userId), eq(journalEntry.libraryGameId, gameId)));
}

export function groupSessionMinutes(
  rows: readonly Readonly<{ gameId: string; minutes: number }>[],
): ReadonlyMap<string, number> {
  return new Map(rows.map(({ gameId, minutes }) => [gameId, minutes]));
}

/**
 * Los motivos del abandono actual de los juegos en «Abandonado»: los de su último cambio de estado, si es el que
 * los llevó ahí. Se mira el último cambio del juego, no el último a «Abandonado»: si se borra el abandono actual,
 * uno más viejo no vuelve a la tarjeta. Solo los que tienen algún motivo (`07` design.md §3). `gameId` acota a un
 * juego.
 */
export async function abandonmentsByGame(
  db: Database,
  userId: string,
  gameId?: string,
): Promise<ReadonlyMap<string, Abandonment>> {
  const rows = await db
    .select({
      id: journalEntry.id,
      gameId: journalEntry.libraryGameId,
      toStatusId: journalEntry.toStatusId,
      currentStatusId: libraryGame.statusId,
    })
    .from(journalEntry)
    .innerJoin(libraryGame, eq(journalEntry.libraryGameId, libraryGame.id))
    .innerJoin(status, eq(libraryGame.statusId, status.id))
    .where(
      and(
        eq(journalEntry.userId, userId),
        eq(libraryGame.userId, userId),
        eq(journalEntry.kind, "status_change"),
        eq(status.systemKey, ABANDONED_KEY),
        gameId === undefined ? undefined : eq(journalEntry.libraryGameId, gameId),
      ),
    )
    .orderBy(desc(journalEntry.createdAt), desc(journalEntry.id));
  const latest = new Map<string, (typeof rows)[number]>();

  for (const row of rows) {
    if (!latest.has(row.gameId)) {
      latest.set(row.gameId, row);
    }
  }

  for (const [game, row] of latest) {
    if (row.toStatusId !== row.currentStatusId) {
      latest.delete(game);
    }
  }

  const reasons = await reasonsByEntry(
    db,
    userId,
    [...latest.values()].map(({ id }) => id),
  );
  const byGame = new Map<string, Abandonment>();

  for (const [game, row] of latest) {
    const named = reasons.get(row.id) ?? [];

    if (named.length > 0) {
      byGame.set(game, { reasons: named });
    }
  }

  return byGame;
}

function ownEntry(userId: string, entryId: string) {
  return and(eq(journalEntry.id, entryId), eq(journalEntry.userId, userId));
}

function ownLog(userId: string, entryId: string) {
  return and(ownEntry(userId, entryId), eq(journalEntry.kind, "log"));
}

function assertFound(rows: readonly unknown[]): void {
  if (rows.length === 0) {
    throw new JournalEntryNotFoundError();
  }
}

export function createJournalRepository(db: Database): JournalRepository {
  return {
    async listForGame(userId, gameId) {
      const rows = await db
        .select({ entry: journalEntry, statusName: status.name, statusKey: status.systemKey })
        .from(journalEntry)
        .leftJoin(status, eq(journalEntry.toStatusId, status.id))
        .where(and(eq(journalEntry.libraryGameId, gameId), eq(journalEntry.userId, userId)))
        // El mismo orden que `sortJournal`: la fecha, el momento de carga y el id para desempatar.
        .orderBy(desc(journalEntry.occurredOn), desc(journalEntry.createdAt), desc(journalEntry.id));
      const reasons = await reasonsByEntry(
        db,
        userId,
        rows.map((row) => row.entry.id),
      );

      return rows.map((row) =>
        toJournalEntry(row.entry, { name: row.statusName, systemKey: row.statusKey }, reasons.get(row.entry.id) ?? []),
      );
    },

    addLog(userId, gameId, value) {
      return db.transaction(async (tx) => {
        const [game] = await tx
          .select({ id: libraryGame.id })
          .from(libraryGame)
          .where(and(eq(libraryGame.id, gameId), eq(libraryGame.userId, userId)))
          .limit(1);

        if (!game) {
          throw new GameNotFoundError();
        }

        await tx.insert(journalEntry).values(toNewLogRow(userId, gameId, value));
      });
    },

    async updateLog(userId, entryId, value) {
      assertFound(
        await db
          .update(journalEntry)
          .set(toLogValues(value))
          .where(ownLog(userId, entryId))
          .returning({ id: journalEntry.id }),
      );
    },

    async removeEntry(userId, entryId) {
      // Los motivos se van con la entrada: `journal_entry_reason` la sigue en cascada.
      assertFound(await db.delete(journalEntry).where(ownEntry(userId, entryId)).returning({ id: journalEntry.id }));
    },

    async findLastStatusChange(userId, gameId) {
      const [row] = await db
        .select({ id: journalEntry.id, toStatusId: journalEntry.toStatusId })
        .from(journalEntry)
        .where(
          and(
            eq(journalEntry.libraryGameId, gameId),
            eq(journalEntry.userId, userId),
            eq(journalEntry.kind, "status_change"),
          ),
        )
        .orderBy(desc(journalEntry.createdAt), desc(journalEntry.id))
        .limit(1);

      return row?.toStatusId ? { id: row.id, toStatusId: row.toStatusId } : null;
    },

    annotateAbandon(userId, entryId, value) {
      return db.transaction(async (tx) => {
        assertFound(
          await tx
            .update(journalEntry)
            .set({ note: value.note })
            .where(and(eq(journalEntry.id, entryId), eq(journalEntry.userId, userId), eq(journalEntry.kind, "status_change")))
            .returning({ id: journalEntry.id }),
        );
        await tx.delete(journalEntryReason).where(eq(journalEntryReason.journalEntryId, entryId));

        if (value.reasonIds.length > 0) {
          await tx
            .insert(journalEntryReason)
            .values(value.reasonIds.map((reasonId) => ({ userId, journalEntryId: entryId, reasonId })));
        }
      });
    },
  };
}
