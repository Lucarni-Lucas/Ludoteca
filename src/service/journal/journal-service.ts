import { GameNotFoundError } from "@/model/game/errors";
import type { LibraryGame } from "@/model/game/library-game";
import {
  type AbandonNote,
  abandonTarget,
  type JournalEntry,
  type LastStatusChange,
  type LogDetails,
  normalizeAbandonNote,
  type ValidLog,
  validateLogEntry,
} from "@/model/journal/journal-entry";
import { ReasonNotFoundError } from "@/model/status/errors";

type JournalServiceDependencies = Readonly<{
  gameRepo: Readonly<{ findById(userId: string, gameId: string): Promise<LibraryGame | null> }>;
  journalRepo: Readonly<{
    listForGame(userId: string, gameId: string): Promise<readonly JournalEntry[]>;
    addLog(userId: string, gameId: string, value: ValidLog): Promise<void>;
    updateLog(userId: string, entryId: string, value: ValidLog): Promise<void>;
    removeEntry(userId: string, entryId: string): Promise<void>;
    findLastStatusChange(userId: string, gameId: string): Promise<LastStatusChange | null>;
    annotateAbandon(userId: string, entryId: string, value: AbandonNote): Promise<void>;
  }>;
  reasonRepo: Readonly<{ findCurrentIds(userId: string, reasonIds: readonly string[]): Promise<readonly string[]> }>;
  clock: Readonly<{ today(): string }>;
}>;

export type JournalService = Readonly<{
  /** Ya ordenado como pide `sortJournal`. */
  listForGame(userId: string, gameId: string): Promise<readonly JournalEntry[]>;
  addEntry(userId: string, gameId: string, details: LogDetails): Promise<void>;
  updateEntry(userId: string, entryId: string, details: LogDetails): Promise<void>;
  /** Lo anotado o un cambio de estado: el juego sigue en el estado que tiene. */
  removeEntry(userId: string, entryId: string): Promise<void>;
  /** Los motivos y la nota de «¿Por qué lo dejás?», sobre el cambio que llevó el juego a «Abandonado». */
  noteAbandon(userId: string, gameId: string, details: AbandonNote): Promise<void>;
}>;

export function createJournalService({ gameRepo, journalRepo, reasonRepo, clock }: JournalServiceDependencies): JournalService {
  async function getGame(userId: string, gameId: string) {
    const game = await gameRepo.findById(userId, gameId);

    if (!game) {
      throw new GameNotFoundError();
    }

    return game;
  }

  /** Un motivo ajeno, quitado o inexistente no se anota. */
  async function assertCurrentReasons(userId: string, reasonIds: readonly string[]): Promise<void> {
    const found = await reasonRepo.findCurrentIds(userId, reasonIds);

    if (found.length !== reasonIds.length) {
      throw new ReasonNotFoundError();
    }
  }

  return {
    listForGame(userId, gameId) {
      return journalRepo.listForGame(userId, gameId);
    },

    async addEntry(userId, gameId, details) {
      const valid = validateLogEntry(details, clock.today());
      await getGame(userId, gameId);
      await journalRepo.addLog(userId, gameId, valid);
    },

    async updateEntry(userId, entryId, details) {
      await journalRepo.updateLog(userId, entryId, validateLogEntry(details, clock.today()));
    },

    removeEntry(userId, entryId) {
      return journalRepo.removeEntry(userId, entryId);
    },

    async noteAbandon(userId, gameId, details) {
      const value = normalizeAbandonNote(details);
      const [game, last] = await Promise.all([getGame(userId, gameId), journalRepo.findLastStatusChange(userId, gameId)]);
      const entryId = abandonTarget(game, last);
      await assertCurrentReasons(userId, value.reasonIds);
      await journalRepo.annotateAbandon(userId, entryId, value);
    },
  };
}
