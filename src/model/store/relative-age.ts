const MS_PER_MINUTE = 60_000;
const MINUTES_PER_HOUR = 60;
const MS_PER_DAY = 86_400_000;
/** Hasta acá es «hace un momento»: lo que acaba de terminar «Sincronizar ahora». */
export const MOMENT_MINUTES = 5;

/** Un instante con su día en la zona horaria de la app: el día lo calcula quien tiene el reloj. */
export type DatedInstant = Readonly<{ instant: string; day: string }>;

export type RelativeAge =
  | Readonly<{ kind: "moment" }>
  | Readonly<{ kind: "minutes" | "hours"; value: number }>
  | Readonly<{ kind: "yesterday" }>
  | Readonly<{ kind: "date"; date: string }>;

function dayNumber(day: string): number {
  const [year, month, date] = day.split("-").map(Number);
  return Date.UTC(year, month - 1, date) / MS_PER_DAY;
}

/**
 * Cuánto pasó, en el tramo que se muestra: los minutos y las horas valen dentro del mismo día; el día anterior
 * es «ayer» aunque hayan pasado dos horas, y antes, la fecha.
 */
export function relativeAge(at: DatedInstant, now: DatedInstant): RelativeAge {
  const minutes = Math.floor((Date.parse(now.instant) - Date.parse(at.instant)) / MS_PER_MINUTE);

  if (minutes < MOMENT_MINUTES) {
    return { kind: "moment" };
  }

  if (minutes < MINUTES_PER_HOUR) {
    return { kind: "minutes", value: minutes };
  }

  const days = dayNumber(now.day) - dayNumber(at.day);

  if (days === 0) {
    return { kind: "hours", value: Math.floor(minutes / MINUTES_PER_HOUR) };
  }

  return days === 1 ? { kind: "yesterday" } : { kind: "date", date: at.day };
}
