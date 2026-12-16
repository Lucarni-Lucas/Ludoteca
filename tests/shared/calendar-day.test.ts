import { describe, expect, it } from "vitest";

import { addDays, addMonths, daysBetween, dayOfMonth, startOfMonth, weekdayOf } from "@/shared/calendar-day";

const THURSDAY = 4;

describe("calendar-day", () => {
  it("suma días cruzando el fin de año", () => {
    const day = "2025-12-30";

    const later = addDays(day, 3);

    expect(later).toBe("2026-01-02");
  });

  it("cuenta los días entre dos fechas, negativo si la segunda es anterior", () => {
    const from = "2025-11-15";

    const ahead = daysBetween(from, "2025-11-18");
    const behind = daysBetween(from, "2025-11-13");

    expect(ahead).toBe(3);
    expect(behind).toBe(-2);
  });

  it("suma un mes desde el 31 de enero y cae en el último día de febrero", () => {
    const day = "2026-01-31";

    const next = addMonths(day, 1, 31);

    expect(next).toBe("2026-02-28");
  });

  it("vuelve al día 31 en marzo aunque febrero lo haya recortado", () => {
    const day = "2026-02-28";

    const next = addMonths(day, 1, 31);

    expect(next).toBe("2026-03-31");
  });

  it("cruza el año al sumar meses", () => {
    const day = "2025-11-18";

    const next = addMonths(day, 3, 18);

    expect(next).toBe("2026-02-18");
  });

  it("da el día del mes, el primero del mes y el día de la semana", () => {
    const day = "2025-12-18";

    const parts = [dayOfMonth(day), startOfMonth(day), weekdayOf(day)];

    expect(parts).toEqual([18, "2025-12-01", THURSDAY]);
  });
});
