import { getDatabase } from "@/persistence/db";
import { createGameRepository } from "@/persistence/repository/game/game-repository";
import { createJournalRepository } from "@/persistence/repository/journal/journal-repository";
import { createReasonRepository } from "@/persistence/repository/status/reason-repository";
import { createJournalService, type JournalService } from "@/service/journal/journal-service";
import { clock } from "@/shared/clock";

let journalService: JournalService | undefined;

export function getJournalService(): JournalService {
  journalService ??= createJournalService({
    gameRepo: createGameRepository(getDatabase()),
    journalRepo: createJournalRepository(getDatabase()),
    reasonRepo: createReasonRepository(getDatabase()),
    clock,
  });
  return journalService;
}
