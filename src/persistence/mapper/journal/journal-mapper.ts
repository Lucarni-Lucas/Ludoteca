import type { JournalEntry, JournalName, ValidLog } from "@/model/journal/journal-entry";
import type { journalEntry } from "@/persistence/sql/journal/journal-entry";

type JournalEntryRow = typeof journalEntry.$inferSelect;
type NewJournalEntryRow = typeof journalEntry.$inferInsert;

/** El estado nuevo de un cambio de estado; vacío en lo anotado, que no tiene estados. */
export type ToStatusColumns = Readonly<{ name: string | null; systemKey: string | null }>;

export function toJournalName(name: string, systemKey: string | null): JournalName {
  return { name, systemKey };
}

export function toJournalEntry(row: JournalEntryRow, toStatus: ToStatusColumns, reasons: readonly JournalName[]): JournalEntry {
  const common = { id: row.id, occurredOn: row.occurredOn, createdAt: row.createdAt.toISOString(), note: row.note };

  if (row.kind === "log") {
    return { ...common, kind: "log", durationMinutes: row.durationMinutes };
  }

  return {
    ...common,
    kind: "status_change",
    status: toJournalName(toStatus.name ?? "", toStatus.systemKey),
    reasons,
    playedMinutes: row.playedMinutes,
  };
}

export function toLogValues(value: ValidLog) {
  return { occurredOn: value.occurredOn, durationMinutes: value.durationMinutes, note: value.note };
}

export function toNewLogRow(userId: string, libraryGameId: string, value: ValidLog): NewJournalEntryRow {
  return { ...toLogValues(value), userId, libraryGameId, kind: "log" };
}
