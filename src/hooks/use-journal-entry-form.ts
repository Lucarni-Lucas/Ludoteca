"use client";

import { useState } from "react";

import { durationParts, hasLogContent, type LogEntry } from "@/model/journal/journal-entry";

/** Lo que manda «Anotar en el diario»; la forma la valida la acción y las reglas, el modelo. */
export type JournalEntryFormValues = Readonly<{
  occurredOn: string;
  hours: string;
  minutes: string;
  note: string;
}>;

function initialValues(entry: LogEntry | null, today: string): JournalEntryFormValues {
  if (!entry) {
    return { occurredOn: today, hours: "", minutes: "", note: "" };
  }

  const parts = entry.durationMinutes === null ? null : durationParts(entry.durationMinutes);
  return {
    occurredOn: entry.occurredOn,
    hours: parts && parts.hours > 0 ? String(parts.hours) : "",
    minutes: parts && parts.minutes > 0 ? String(parts.minutes) : "",
    note: entry.note ?? "",
  };
}

function toNumber(text: string): number | null {
  return text.trim() === "" ? null : Number(text.trim());
}

/** Arranca con la fecha de hoy, o con lo anotado si se edita. */
export function useJournalEntryForm(entry: LogEntry | null, today: string) {
  const [values, setValues] = useState<JournalEntryFormValues>(() => initialValues(entry, today));
  const [empty, setEmpty] = useState(false);

  function change(changes: Partial<JournalEntryFormValues>): void {
    setEmpty(false);
    setValues((current) => ({ ...current, ...changes }));
  }

  return {
    values,
    /** Sin tiempo ni texto no se manda: el aviso aparece sin esperar al servidor. */
    empty,
    setOccurredOn: (occurredOn: string) => change({ occurredOn }),
    setHours: (hours: string) => change({ hours }),
    setMinutes: (minutes: string) => change({ minutes }),
    setNote: (note: string) => change({ note }),
    /** `null` si está vacío: en ese caso marca el aviso. */
    submitted(): JournalEntryFormValues | null {
      const filled = hasLogContent({ hours: toNumber(values.hours), minutes: toNumber(values.minutes), note: values.note });
      setEmpty(!filled);
      return filled ? values : null;
    },
  };
}
