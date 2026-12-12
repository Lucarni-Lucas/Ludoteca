import type { JournalStatusChange, LogEntry } from "@/model/journal/journal-entry";

export const TODAY = "2026-12-10";

export function logEntry(overrides: Partial<LogEntry> = {}): LogEntry {
  return {
    kind: "log",
    id: "entrada",
    occurredOn: "2026-11-03",
    createdAt: "2026-11-03T21:00:00.000Z",
    durationMinutes: 130,
    note: "Me cuesta dejar de leer cada diálogo",
    ...overrides,
  };
}

export function statusChange(overrides: Partial<JournalStatusChange> = {}): JournalStatusChange {
  return {
    kind: "status_change",
    id: "cambio",
    occurredOn: "2026-10-28",
    createdAt: "2026-10-28T21:00:00.000Z",
    status: { name: "Jugando", systemKey: "playing" },
    reasons: [],
    playedMinutes: null,
    note: null,
    ...overrides,
  };
}

/** Nueve sesiones que suman 18 h, más el cambio a «Jugando» del principio, como el diseño. */
export function discoElysiumJournal(): readonly (LogEntry | JournalStatusChange)[] {
  const sessions = Array.from({ length: 9 }, (_, index) =>
    logEntry({
      id: `sesión-${index + 1}`,
      occurredOn: `2026-11-${String(9 - index).padStart(2, "0")}`,
      durationMinutes: 120,
      note: index === 0 ? "Me cuesta dejar de leer cada diálogo" : null,
    }),
  );
  return [...sessions, statusChange()];
}
