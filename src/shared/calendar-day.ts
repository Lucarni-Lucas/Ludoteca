// Cuentas con días `AAAA-MM-DD`, sin horas ni zonas: el día ya sale de `clock`, en la zona de la app.

const MS_PER_DAY = 86_400_000;
const ISO_DATE_LENGTH = 10;
const MONTHS_PER_YEAR = 12;

function partsOf(day: string): Readonly<{ year: number; month: number; date: number }> {
  const [year, month, date] = day.split("-").map(Number);
  return { year, month, date };
}

/** Días desde 1970: sirve para comparar y restar días sin pasar por una zona horaria. */
export function dayNumber(day: string): number {
  const { year, month, date } = partsOf(day);
  return Date.UTC(year, month - 1, date) / MS_PER_DAY;
}

function dayOf(number: number): string {
  return new Date(number * MS_PER_DAY).toISOString().slice(0, ISO_DATE_LENGTH);
}

export function addDays(day: string, days: number): string {
  return dayOf(dayNumber(day) + days);
}

/** Cuántos días van de `from` a `to`: negativo si `to` es anterior. */
export function daysBetween(from: string, to: string): number {
  return dayNumber(to) - dayNumber(from);
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** El día del mes de una fecha: 18 en `2025-11-18`. */
export function dayOfMonth(day: string): number {
  return partsOf(day).date;
}

/** El día de la semana, de 0 (domingo) a 6 (sábado). */
export function weekdayOf(day: string): number {
  return new Date(dayNumber(day) * MS_PER_DAY).getUTCDay();
}

/** El primer día del mes de una fecha. */
export function startOfMonth(day: string): string {
  const { year, month } = partsOf(day);
  return `${year}-${String(month).padStart(2, "0")}-01`;
}

/**
 * Suma meses y se queda en el día `anchorDay`, recortado al último del mes: el 31 de enero más un mes es el 28 de
 * febrero, y más dos, el 31 de marzo.
 */
export function addMonths(day: string, months: number, anchorDay: number): string {
  const { year, month } = partsOf(day);
  const monthIndex = month - 1 + months;
  const targetYear = year + Math.floor(monthIndex / MONTHS_PER_YEAR);
  const targetMonth = (((monthIndex % MONTHS_PER_YEAR) + MONTHS_PER_YEAR) % MONTHS_PER_YEAR) + 1;
  const date = Math.min(anchorDay, daysInMonth(targetYear, targetMonth));
  return `${targetYear}-${String(targetMonth).padStart(2, "0")}-${String(date).padStart(2, "0")}`;
}

