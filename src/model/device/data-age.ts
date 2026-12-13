const MS_PER_MINUTE = 60_000;
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;

/** Qué tan viejos son los datos de la copia, para el aviso «Datos de hace 2 h». */
export type DataAge =
  | Readonly<{ unit: "moment" }>
  | Readonly<{ unit: "minutes" | "hours" | "days"; count: number }>;

/**
 * Redondea para abajo: «hace 2 h» hasta las 2 h 59 min. Una fecha en el futuro (el reloj del celu atrasado
 * respecto del servidor) es «un momento», no un número negativo.
 */
export function dataAge(savedAt: string, now: Date): DataAge {
  const minutes = Math.floor((now.getTime() - Date.parse(savedAt)) / MS_PER_MINUTE);

  if (Number.isNaN(minutes) || minutes < 1) {
    return { unit: "moment" };
  }

  if (minutes < MINUTES_PER_HOUR) {
    return { unit: "minutes", count: minutes };
  }

  const hours = Math.floor(minutes / MINUTES_PER_HOUR);

  if (hours < HOURS_PER_DAY) {
    return { unit: "hours", count: hours };
  }

  return { unit: "days", count: Math.floor(hours / HOURS_PER_DAY) };
}
