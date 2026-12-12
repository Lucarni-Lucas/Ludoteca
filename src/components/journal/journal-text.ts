import { useTranslations } from "next-intl";

import { reasonName } from "@/components/status/reason-text";
import { statusName } from "@/components/status/status-text";
import { useDateFormat } from "@/i18n/dates";
import {
  durationParts,
  type JournalEntry,
  type JournalName,
  type JournalStatusChange,
  type JournalSummary,
} from "@/model/journal/journal-entry";

const SEPARATOR = " · ";
const MINUTE_DIGITS = 2;

type AbandonDetails = Readonly<{ reasons: readonly JournalName[]; playedMinutes: number | null }>;

/** Lo que se borra junto con un cambio de estado, para avisarlo en la confirmación (`07` design.md §4). */
function annotatedOf(entry: JournalStatusChange): "reasons" | "note" | "both" | "none" {
  const reasons = entry.reasons.length > 0;
  const note = entry.note !== null;

  if (reasons && note) {
    return "both";
  }

  if (reasons) {
    return "reasons";
  }

  return note ? "note" : "none";
}

/** Pone en palabras el diario: «2 h 10 min», «9 sesiones · 18 h» y «Pasó a Abandonado · Me aburrió · con 14 h jugadas». */
export function useJournalText() {
  const t = useTranslations("journal");
  const tStatus = useTranslations("status");
  const tReasons = useTranslations("reasons");
  const { dayMonth, dayMonthYear } = useDateFormat();

  /** Con horas, los minutos van en dos cifras, como el diseño: «3 h 05 min». */
  function duration(totalMinutes: number): string {
    const { hours, minutes } = durationParts(totalMinutes);

    if (hours === 0) {
      return t("duration.minutes", { minutes: String(minutes) });
    }

    return minutes === 0
      ? t("duration.hours", { hours: String(hours) })
      : t("duration.hoursMinutes", { hours: String(hours), minutes: String(minutes).padStart(MINUTE_DIGITS, "0") });
  }

  /** «Pasó a Abandonado», sin lo anotado al abandonar. */
  function statusChange(entry: JournalStatusChange): string {
    return t("statusChange", { status: statusName(entry.status, tStatus) });
  }

  /** Una fecha de otro año lleva el año: «3 mar 2024». */
  function date(value: string, today: string): string {
    return value.slice(0, 4) === today.slice(0, 4) ? dayMonth(value) : dayMonthYear(value);
  }

  /** «Me aburrió · con 14 h jugadas»: lo que se anotó al abandonar, sin el estado. */
  function abandonDetails({ reasons, playedMinutes }: AbandonDetails): readonly string[] {
    const played = playedMinutes === null ? [] : [t("playedWith", { duration: duration(playedMinutes) })];
    return [...reasons.map((reason) => reasonName(reason, tReasons)), ...played];
  }

  return {
    duration,
    /** Sin sesiones no hay resumen: el encabezado dice solo «Diario». */
    summary: (value: JournalSummary): string | null =>
      value.sessions === 0 ? null : t("summary", { count: value.sessions, duration: duration(value.minutes) }),
    date,
    /** Los motivos de un abandono, para el «i» de la tarjeta: «Me aburrió · Problemas técnicos». */
    reasons: (reasons: readonly JournalName[]): string => reasons.map((reason) => reasonName(reason, tReasons)).join(SEPARATOR),
    /** La confirmación de borrar: un cambio de estado se nombra y avisa qué se va con él (`07` design.md §4). */
    removeDescription(entry: JournalEntry, today: string): string {
      const when = date(entry.occurredOn, today);

      return entry.kind === "log"
        ? t("removeDescription", { date: when })
        : t("removeChangeDescription", { change: statusChange(entry), date: when, annotated: annotatedOf(entry) });
    },
    /** La columna del medio: el tiempo de una sesión o el cambio de estado; vacía en una nota. */
    detail(entry: JournalEntry): string | null {
      if (entry.kind === "log") {
        return entry.durationMinutes === null ? null : duration(entry.durationMinutes);
      }

      return [statusChange(entry), ...abandonDetails(entry)].join(SEPARATOR);
    },
  };
}
