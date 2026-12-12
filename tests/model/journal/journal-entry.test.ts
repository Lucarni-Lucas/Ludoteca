import { describe, expect, it } from "vitest";

import { EmptyJournalEntryError, JournalDateInFutureError, JournalDurationOutOfRangeError } from "@/model/journal/errors";
import {
  durationParts,
  hasLogContent,
  isSession,
  type JournalEntry,
  journalSummary,
  type LogDetails,
  type LogEntry,
  type JournalStatusChange,
  sortJournal,
  validateLogEntry,
} from "@/model/journal/journal-entry";

const TODAY = "2026-12-10";
const NOTHING: LogDetails = { occurredOn: null, hours: null, minutes: null, note: null };

function log(overrides: Partial<LogEntry> = {}): LogEntry {
  return {
    kind: "log",
    id: "entrada",
    occurredOn: TODAY,
    createdAt: `${TODAY}T12:00:00.000Z`,
    durationMinutes: null,
    note: "Nota",
    ...overrides,
  };
}

function statusChange(overrides: Partial<JournalStatusChange> = {}): JournalStatusChange {
  return {
    kind: "status_change",
    id: "cambio",
    occurredOn: TODAY,
    createdAt: `${TODAY}T12:00:00.000Z`,
    status: { name: "Jugando", systemKey: "playing" },
    reasons: [],
    playedMinutes: null,
    note: null,
    ...overrides,
  };
}

function ids(entries: readonly JournalEntry[]): string[] {
  return entries.map((entry) => entry.id);
}

describe("validateLogEntry", () => {
  it("Sesión con nota", () => {
    const details = { ...NOTHING, hours: 2, minutes: 10, note: "Me cuesta dejar de leer cada diálogo" };

    const valid = validateLogEntry(details, TODAY);

    expect(valid).toEqual({ occurredOn: TODAY, durationMinutes: 130, note: "Me cuesta dejar de leer cada diálogo" });
  });

  it("Solo el tiempo", () => {
    const details = { ...NOTHING, minutes: 45 };

    const valid = validateLogEntry(details, TODAY);

    expect(valid).toEqual({ occurredOn: TODAY, durationMinutes: 45, note: null });
  });

  it("Solo el texto", () => {
    const details = { ...NOTHING, occurredOn: "2026-12-01", note: "Arranqué con un detective que duda de todo" };

    const valid = validateLogEntry(details, TODAY);

    expect(valid).toEqual({ occurredOn: "2026-12-01", durationMinutes: null, note: "Arranqué con un detective que duda de todo" });
  });

  it("Entrada vacía", () => {
    const details = NOTHING;

    const validate = () => validateLogEntry(details, TODAY);

    expect(validate).toThrow(EmptyJournalEntryError);
  });

  it("toma 0 h 0 min como «sin tiempo»", () => {
    const details = { ...NOTHING, hours: 0, minutes: 0 };

    const validate = () => validateLogEntry(details, TODAY);

    expect(validate).toThrow(EmptyJournalEntryError);
  });

  it("toma un texto con solo espacios como «sin texto» y le saca los espacios de los bordes al resto", () => {
    const empty = { ...NOTHING, note: "   " };
    const padded = { ...NOTHING, note: "  Buen jefe final  " };

    const validate = () => validateLogEntry(empty, TODAY);
    const valid = validateLogEntry(padded, TODAY);

    expect(validate).toThrow(EmptyJournalEntryError);
    expect(valid.note).toBe("Buen jefe final");
  });

  it("rechaza 60 minutos", () => {
    const details = { ...NOTHING, hours: 1, minutes: 60 };

    const validate = () => validateLogEntry(details, TODAY);

    expect(validate).toThrow(JournalDurationOutOfRangeError);
  });

  it("rechaza horas no enteras o negativas y acepta hasta 9999", () => {
    const fractional = { ...NOTHING, hours: 1.5 };
    const negative = { ...NOTHING, hours: -1 };
    const tooMany = { ...NOTHING, hours: 10_000 };
    const most = { ...NOTHING, hours: 9999, minutes: 59 };

    const valid = validateLogEntry(most, TODAY);

    expect(() => validateLogEntry(fractional, TODAY)).toThrow(JournalDurationOutOfRangeError);
    expect(() => validateLogEntry(negative, TODAY)).toThrow(JournalDurationOutOfRangeError);
    expect(() => validateLogEntry(tooMany, TODAY)).toThrow(JournalDurationOutOfRangeError);
    expect(valid.durationMinutes).toBe(599_999);
  });

  it("rechaza mañana y acepta hoy", () => {
    const tomorrow = { ...NOTHING, occurredOn: "2026-12-11", note: "Nota" };
    const today = { ...NOTHING, occurredOn: TODAY, note: "Nota" };

    const validate = () => validateLogEntry(tomorrow, TODAY);
    const valid = validateLogEntry(today, TODAY);

    expect(validate).toThrow(JournalDateInFutureError);
    expect(valid.occurredOn).toBe(TODAY);
  });
});

describe("hasLogContent", () => {
  it.each([
    { name: "solo minutos", details: { hours: null, minutes: 45, note: null }, expected: true },
    { name: "solo horas", details: { hours: 2, minutes: 0, note: "" }, expected: true },
    { name: "solo texto", details: { hours: null, minutes: null, note: "Nota" }, expected: true },
    { name: "0 h 0 min y espacios", details: { hours: 0, minutes: 0, note: "   " }, expected: false },
    { name: "nada", details: { hours: null, minutes: null, note: null }, expected: false },
  ])("con $name da $expected", ({ details, expected }) => {
    const input = details;

    const has = hasLogContent(input);

    expect(has).toBe(expected);
  });
});

describe("sortJournal", () => {
  it("Fecha vieja", () => {
    const entries = [
      log({ id: "2023", occurredOn: "2023-08-14", durationMinutes: 90, note: null }),
      log({ id: "2025", occurredOn: "2025-02-01", durationMinutes: 60, note: null }),
      log({ id: "nota", occurredOn: "2024-03-03", createdAt: `${TODAY}T15:00:00.000Z` }),
    ];

    const sorted = sortJournal(entries);

    expect(ids(sorted)).toEqual(["2025", "nota", "2023"]);
  });

  it("Dos entradas del mismo día", () => {
    const entries = [
      log({ id: "nota", createdAt: `${TODAY}T18:30:00.000Z` }),
      log({ id: "sesión", createdAt: `${TODAY}T18:00:00.000Z`, durationMinutes: 130 }),
    ];

    const sorted = sortJournal(entries.toReversed());

    expect(ids(sorted)).toEqual(["nota", "sesión"]);
  });

  it("ordena juntos lo anotado y los cambios de estado", () => {
    const entries = [
      statusChange({ id: "cambio", occurredOn: "2026-11-01" }),
      log({ id: "sesión", occurredOn: "2026-11-20", durationMinutes: 60 }),
    ];

    const sorted = sortJournal(entries);

    expect(ids(sorted)).toEqual(["sesión", "cambio"]);
  });

  it("con el mismo día y el mismo momento de carga desempata por id, siempre igual", () => {
    const entries = [log({ id: "a" }), log({ id: "b" })];

    const sorted = sortJournal(entries);
    const reversed = sortJournal(entries.toReversed());

    expect(ids(sorted)).toEqual(ids(reversed));
  });
});

describe("journalSummary", () => {
  it("Las notas no suman horas", () => {
    const entries = [
      log({ id: "1", durationMinutes: 130, note: null }),
      log({ id: "2", durationMinutes: 185, note: "Primer invierno" }),
      log({ id: "nota", durationMinutes: null, note: "Me casé con Abigail" }),
      statusChange({ playedMinutes: 600 }),
    ];

    const summary = journalSummary(entries);

    expect(summary).toEqual({ sessions: 2, minutes: 315 });
  });

  it("sin sesiones da cero", () => {
    const entries = [log(), statusChange()];

    const summary = journalSummary(entries);

    expect(summary).toEqual({ sessions: 0, minutes: 0 });
  });

  it("solo una entrada anotada con tiempo es sesión", () => {
    const session = log({ durationMinutes: 45 });
    const note = log();

    const kinds = [isSession(session), isSession(note), isSession(statusChange())];

    expect(kinds).toEqual([true, false, false]);
  });
});

describe("durationParts", () => {
  it.each([
    { minutes: 45, expected: { hours: 0, minutes: 45 } },
    { minutes: 130, expected: { hours: 2, minutes: 10 } },
    { minutes: 185, expected: { hours: 3, minutes: 5 } },
    { minutes: 1080, expected: { hours: 18, minutes: 0 } },
  ])("separa $minutes minutos en horas y minutos", ({ minutes, expected }) => {
    const total = minutes;

    const parts = durationParts(total);

    expect(parts).toEqual(expected);
  });
});
