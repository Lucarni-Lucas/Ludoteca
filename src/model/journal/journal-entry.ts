import { ABANDONED_KEY } from "@/model/status/status";

import {
  EmptyJournalEntryError,
  JournalDateInFutureError,
  JournalDurationOutOfRangeError,
  NotAbandonedError,
} from "./errors";

// `log` es lo que anota el usuario: con tiempo es una sesión y sin tiempo, una nota (07 design.md §3).
export const JOURNAL_ENTRY_KINDS = ["status_change", "log"] as const;

export type JournalEntryKind = (typeof JOURNAL_ENTRY_KINDS)[number];

/** Una fila nueva del diario, ya decidida por el modelo. */
export type StatusChangeEntry = Readonly<{
  occurredOn: string;
  fromStatusId: string;
  toStatusId: string;
  /** Las horas jugadas al pasar a «Abandonado» (`07` design.md §7). */
  playedMinutes?: number;
}>;

export const MINUTES_PER_HOUR = 60;
export const MAX_LOG_HOURS = 9999;
export const MAX_LOG_NOTE_LENGTH = 2000;

/** Un estado o un motivo como lo nombra el diario: los de fábrica sin renombrar se muestran en el idioma elegido. */
export type JournalName = Readonly<{ name: string; systemKey: string | null }>;

/** Lo anotado: con `durationMinutes` es una sesión; sin, una nota. */
export type LogEntry = Readonly<{
  kind: "log";
  id: string;
  occurredOn: string;
  createdAt: string;
  durationMinutes: number | null;
  note: string | null;
}>;

/** Un cambio de estado tal como se lee en el diario, con lo anotado al abandonar. */
export type JournalStatusChange = Readonly<{
  kind: "status_change";
  id: string;
  occurredOn: string;
  createdAt: string;
  status: JournalName;
  reasons: readonly JournalName[];
  playedMinutes: number | null;
  note: string | null;
}>;

export type JournalEntry = LogEntry | JournalStatusChange;

/** Lo que escribe el usuario, todavía sin validar. Fecha vacía es «hoy». */
export type LogDetails = Readonly<{
  occurredOn: string | null;
  hours: number | null;
  minutes: number | null;
  note: string | null;
}>;

export type ValidLog = Readonly<{
  occurredOn: string;
  durationMinutes: number | null;
  note: string | null;
}>;

function isWhole(value: number, max: number): boolean {
  return Number.isInteger(value) && value >= 0 && value <= max;
}

/** 0 h 0 min es «sin tiempo»: una nota. */
function durationOf(hours: number | null, minutes: number | null): number | null {
  const wholeHours = hours ?? 0;
  const wholeMinutes = minutes ?? 0;

  if (!isWhole(wholeHours, MAX_LOG_HOURS) || !isWhole(wholeMinutes, MINUTES_PER_HOUR - 1)) {
    throw new JournalDurationOutOfRangeError({ maxHours: MAX_LOG_HOURS });
  }

  const total = wholeHours * MINUTES_PER_HOUR + wholeMinutes;
  return total === 0 ? null : total;
}

/** El texto sin los espacios de los bordes; vacío es «sin texto». */
export function normalizeLogNote(note: string | null | undefined): string | null {
  const trimmed = note?.trim() ?? "";
  return trimmed === "" ? null : trimmed;
}

const noteOf = normalizeLogNote;

/** Lo que el formulario puede revisar antes de mandar: si hay tiempo o texto. El resto lo valida `validateLogEntry`. */
export function hasLogContent(details: Pick<LogDetails, "hours" | "minutes" | "note">): boolean {
  return (details.hours ?? 0) + (details.minutes ?? 0) > 0 || noteOf(details.note) !== null;
}

export function validateLogEntry(details: LogDetails, today: string): ValidLog {
  const occurredOn = details.occurredOn ?? today;

  if (occurredOn > today) {
    throw new JournalDateInFutureError();
  }

  const durationMinutes = durationOf(details.hours, details.minutes);
  const note = noteOf(details.note);

  if (durationMinutes === null && note === null) {
    throw new EmptyJournalEntryError();
  }

  return { occurredOn, durationMinutes, note };
}

function descending(a: string, b: string): number {
  if (a === b) {
    return 0;
  }

  return a < b ? 1 : -1;
}

/**
 * De la más nueva a la más vieja; en el mismo día, la última cargada arriba. Editar no mueve una entrada dentro
 * de su día porque conserva su `createdAt`. El id solo desempata para que el orden sea siempre el mismo.
 */
export function sortJournal(entries: readonly JournalEntry[]): readonly JournalEntry[] {
  return entries.toSorted(
    (a, b) => descending(a.occurredOn, b.occurredOn) || descending(a.createdAt, b.createdAt) || descending(a.id, b.id),
  );
}

export function isSession(entry: JournalEntry): entry is LogEntry & Readonly<{ durationMinutes: number }> {
  return entry.kind === "log" && entry.durationMinutes !== null;
}

export type JournalSummary = Readonly<{ sessions: number; minutes: number }>;

/** Solo las sesiones suman: una nota o un cambio de estado no tienen tiempo jugado. */
export function journalSummary(entries: readonly JournalEntry[]): JournalSummary {
  const sessions = entries.filter(isSession);
  return { sessions: sessions.length, minutes: sessions.reduce((total, entry) => total + entry.durationMinutes, 0) };
}

export type DurationParts = Readonly<{ hours: number; minutes: number }>;

export function durationParts(totalMinutes: number): DurationParts {
  return { hours: Math.floor(totalMinutes / MINUTES_PER_HOUR), minutes: totalMinutes % MINUTES_PER_HOUR };
}

/** El último cambio de estado de un juego: a qué estado lo llevó. */
export type LastStatusChange = Readonly<{ id: string; toStatusId: string }>;

export type AbandonNote = Readonly<{ reasonIds: readonly string[]; note: string | null }>;

/**
 * La entrada del diario donde va lo que se anota al abandonar: el último cambio, si es el que llevó al juego a
 * «Abandonado» y el juego sigue ahí. Si cambió de estado en otra pestaña, no se anota sobre un cambio viejo.
 */
export function abandonTarget(
  game: Readonly<{ status: Readonly<{ id: string; systemKey: string | null }> }>,
  last: LastStatusChange | null,
): string {
  if (game.status.systemKey !== ABANDONED_KEY || last === null || last.toStatusId !== game.status.id) {
    throw new NotAbandonedError();
  }

  return last.id;
}

/** Los motivos sin repetir y la nota sin los espacios de los bordes. */
export function normalizeAbandonNote(details: AbandonNote): AbandonNote {
  return { reasonIds: [...new Set(details.reasonIds)], note: normalizeLogNote(details.note) };
}
