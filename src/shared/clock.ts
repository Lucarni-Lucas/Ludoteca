export const APP_TIME_ZONE = "America/Argentina/Buenos_Aires";

// en-CA formatea como AAAA-MM-DD, que es el formato en el que viajan las fechas.
const dayFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: APP_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** El día de un instante guardado en la base, en la zona horaria de la app. */
export function appDateOf(instant: Date | string): string {
  return dayFormatter.format(new Date(instant));
}

export type Clock = Readonly<{
  today(): string;
}>;

/** Aparte de `Clock`: así los servicios que solo piden el día no cambian (design.md §12). */
export type InstantClock = Readonly<{
  now(): Date;
}>;

/** Vercel corre en UTC: a las 22 h de Buenos Aires ya sería el día siguiente. */
export function createClock(now: () => Date = () => new Date()): Clock & InstantClock {
  return {
    today() {
      return dayFormatter.format(now());
    },
    now,
  };
}

export const clock = createClock();
