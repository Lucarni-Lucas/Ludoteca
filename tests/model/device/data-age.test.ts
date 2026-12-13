import { describe, expect, it } from "vitest";

import { dataAge } from "@/model/device/data-age";

const SAVED_AT = "2026-12-12T10:00:00.000Z";
const SECOND_MS = 1000;
const MINUTE_MS = 60 * SECOND_MS;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

function after(ms: number): Date {
  return new Date(Date.parse(SAVED_AT) + ms);
}

describe("dataAge", () => {
  it("dice «un momento» a los 30 s", () => {
    const now = after(30 * SECOND_MS);

    const age = dataAge(SAVED_AT, now);

    expect(age).toEqual({ unit: "moment" });
  });

  it.each([
    [5 * MINUTE_MS, { unit: "minutes", count: 5 }],
    [59 * MINUTE_MS, { unit: "minutes", count: 59 }],
    [2 * HOUR_MS, { unit: "hours", count: 2 }],
    [23 * HOUR_MS + 59 * MINUTE_MS, { unit: "hours", count: 23 }],
    [DAY_MS, { unit: "days", count: 1 }],
    [3 * DAY_MS + 5 * HOUR_MS, { unit: "days", count: 3 }],
  ])("a los %i ms da %j", (elapsed, expected) => {
    const now = after(elapsed);

    const age = dataAge(SAVED_AT, now);

    expect(age).toEqual(expected);
  });

  it("dice «un momento» si la fecha guardada está en el futuro, con el reloj del celu atrasado", () => {
    const now = after(-10 * MINUTE_MS);

    const age = dataAge(SAVED_AT, now);

    expect(age).toEqual({ unit: "moment" });
  });

  it("dice «un momento» si la fecha guardada no se puede leer", () => {
    const now = after(HOUR_MS);

    const age = dataAge("no es una fecha", now);

    expect(age).toEqual({ unit: "moment" });
  });
});
