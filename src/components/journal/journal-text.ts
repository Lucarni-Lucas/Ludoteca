import { useTranslations } from "next-intl";

import { reasonName } from "@/components/status/reason-text";
import { statusName } from "@/components/status/status-text";
import { useDateFormat } from "@/i18n/dates";
import { durationParts, type JournalEntry, type JournalName, type JournalSummary } from "@/model/journal/journal-entry";

const SEPARATOR = " · ";
const MINUTE_DIGITS = 2;

type AbandonDetails = Readonly<{ reasons: readonly JournalName[]; playedMinutes: number | null }>;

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
    /** Una fecha de otro año lleva el año: «3 mar 2024». */
    date: (date: string, today: string): string => (date.slice(0, 4) === today.slice(0, 4) ? dayMonth(date) : dayMonthYear(date)),
    abandonDetails: (details: AbandonDetails): string => abandonDetails(details).join(SEPARATOR),
    /** La columna del medio: el tiempo de una sesión o el cambio de estado; vacía en una nota. */
    detail(entry: JournalEntry): string | null {
      if (entry.kind === "log") {
        return entry.durationMinutes === null ? null : duration(entry.durationMinutes);
      }

      const change = t("statusChange", { status: statusName(entry.status, tStatus) });
      return [change, ...abandonDetails(entry)].join(SEPARATOR);
    },
  };
}
