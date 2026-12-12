import { describe, expect, it, vi } from "vitest";

import { GameNotFoundError } from "@/model/game/errors";
import { EmptyJournalEntryError, JournalEntryNotFoundError, NotAbandonedError } from "@/model/journal/errors";
import type { AbandonNote, LastStatusChange, LogDetails, ValidLog } from "@/model/journal/journal-entry";
import type { LibraryGame } from "@/model/game/library-game";
import { ReasonNotFoundError } from "@/model/status/errors";
import { createJournalService } from "@/service/journal/journal-service";

import { buildGame, statusByKey } from "../../model/game/library-fixtures";
import { clock, createFakeGameRepo, TODAY, USER_ID } from "../game/fakes";

const DISCO = buildGame({ id: "disco", title: "Disco Elysium" });
const ENTRY_ID = "anotada";
const GTA = buildGame({ id: "gta", title: "Grand Theft Auto V", status: statusByKey("abandoned") });
const LAST_ABANDON: LastStatusChange = { id: "cambio", toStatusId: "abandoned" };
const OWN_REASONS = ["bored", "too_hard"];

function details(overrides: Partial<LogDetails> = {}): LogDetails {
  return { occurredOn: null, hours: 2, minutes: 10, note: "Me cuesta dejar de leer cada diálogo", ...overrides };
}

function buildService(options: Readonly<{ game?: LibraryGame; last?: LastStatusChange | null }> = {}) {
  const ownEntry = async (_userId: string, entryId: string) => {
    if (entryId !== ENTRY_ID) {
      throw new JournalEntryNotFoundError();
    }
  };
  const journalRepo = {
    listForGame: vi.fn(async () => []),
    addLog: vi.fn(async (_userId: string, _gameId: string, _value: ValidLog) => undefined),
    updateLog: vi.fn(async (userId: string, entryId: string, _value: ValidLog) => ownEntry(userId, entryId)),
    removeEntry: vi.fn(ownEntry),
    findLastStatusChange: vi.fn(async () => (options.last === undefined ? LAST_ABANDON : options.last)),
    annotateAbandon: vi.fn(async (_userId: string, _entryId: string, _value: AbandonNote) => undefined),
  };
  const reasonRepo = {
    findCurrentIds: vi.fn(async (_userId: string, ids: readonly string[]) => ids.filter((id) => OWN_REASONS.includes(id))),
  };
  const service = createJournalService({ gameRepo: createFakeGameRepo([options.game ?? DISCO]), journalRepo, reasonRepo, clock });
  return { service, journalRepo };
}

describe("addEntry", () => {
  it("con la fecha vacía anota con la fecha de hoy", async () => {
    const { service, journalRepo } = buildService();

    await service.addEntry(USER_ID, "disco", details());

    expect(journalRepo.addLog).toHaveBeenCalledWith(USER_ID, "disco", {
      occurredOn: TODAY,
      durationMinutes: 130,
      note: "Me cuesta dejar de leer cada diálogo",
    });
  });

  it("Entrada vacía", async () => {
    const { service, journalRepo } = buildService();

    const add = service.addEntry(USER_ID, "disco", details({ hours: null, minutes: null, note: null }));

    await expect(add).rejects.toThrow(EmptyJournalEntryError);
    expect(journalRepo.addLog).not.toHaveBeenCalled();
  });

  it("en un juego de otro usuario da GameNotFoundError y no anota", async () => {
    const { service, journalRepo } = buildService();

    const add = service.addEntry(USER_ID, "ajeno", details());

    await expect(add).rejects.toThrow(GameNotFoundError);
    expect(journalRepo.addLog).not.toHaveBeenCalled();
  });
});

describe("updateEntry", () => {
  it("guarda lo validado", async () => {
    const { service, journalRepo } = buildService();

    await service.updateEntry(USER_ID, ENTRY_ID, details({ occurredOn: "2026-11-01", hours: null, minutes: 45, note: "  " }));

    expect(journalRepo.updateLog).toHaveBeenCalledWith(USER_ID, ENTRY_ID, {
      occurredOn: "2026-11-01",
      durationMinutes: 45,
      note: null,
    });
  });

  it("algo que no existe da JournalEntryNotFoundError", async () => {
    const { service } = buildService();

    const update = service.updateEntry(USER_ID, "otra", details());

    await expect(update).rejects.toThrow(JournalEntryNotFoundError);
  });

  it("vacía no llega al repositorio", async () => {
    const { service, journalRepo } = buildService();

    const update = service.updateEntry(USER_ID, ENTRY_ID, details({ hours: 0, minutes: 0, note: null }));

    await expect(update).rejects.toThrow(EmptyJournalEntryError);
    expect(journalRepo.updateLog).not.toHaveBeenCalled();
  });
});

describe("removeEntry", () => {
  it("borra lo anotado o un cambio de estado, sin tocar el juego", async () => {
    const { service, journalRepo } = buildService();

    await service.removeEntry(USER_ID, ENTRY_ID);

    expect(journalRepo.removeEntry).toHaveBeenCalledWith(USER_ID, ENTRY_ID);
  });

  it("algo que no existe da JournalEntryNotFoundError", async () => {
    const { service } = buildService();

    const remove = service.removeEntry(USER_ID, "otra");

    await expect(remove).rejects.toThrow(JournalEntryNotFoundError);
  });
});

describe("noteAbandon", () => {
  it("Abandonar con motivo: anota el motivo y la nota en el cambio que lo llevó a «Abandonado»", async () => {
    const { service, journalRepo } = buildService({ game: GTA });

    await service.noteAbandon(USER_ID, "gta", { reasonIds: ["bored", "bored"], note: "  Muy largo  " });

    expect(journalRepo.annotateAbandon).toHaveBeenCalledWith(USER_ID, "cambio", { reasonIds: ["bored"], note: "Muy largo" });
  });

  it("un juego que ya salió de «Abandonado» da NotAbandonedError", async () => {
    const { service, journalRepo } = buildService({ game: { ...GTA, status: statusByKey("playing") } });

    const note = service.noteAbandon(USER_ID, "gta", { reasonIds: ["bored"], note: null });

    await expect(note).rejects.toThrow(NotAbandonedError);
    expect(journalRepo.annotateAbandon).not.toHaveBeenCalled();
  });

  it("si el último cambio no fue a «Abandonado» da NotAbandonedError", async () => {
    const { service } = buildService({ game: GTA, last: { id: "otro", toStatusId: "playing" } });

    const note = service.noteAbandon(USER_ID, "gta", { reasonIds: [], note: "Nota" });

    await expect(note).rejects.toThrow(NotAbandonedError);
  });

  it("un motivo de otro usuario o quitado se rechaza", async () => {
    const { service, journalRepo } = buildService({ game: GTA });

    const note = service.noteAbandon(USER_ID, "gta", { reasonIds: ["bored", "ajeno"], note: null });

    await expect(note).rejects.toThrow(ReasonNotFoundError);
    expect(journalRepo.annotateAbandon).not.toHaveBeenCalled();
  });

  it("un juego de otro usuario da GameNotFoundError", async () => {
    const { service } = buildService({ game: GTA });

    const note = service.noteAbandon(USER_ID, "ajeno", { reasonIds: [], note: "Nota" });

    await expect(note).rejects.toThrow(GameNotFoundError);
  });
});
