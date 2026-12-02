import { describe, expect, it } from "vitest";

import { clock as appClock, createClock } from "@/shared/clock";

describe("createClock, el instante", () => {
  it("devuelve el instante del reloj que recibe", () => {
    const instant = new Date("2026-11-30T15:00:00Z");
    const clock = createClock(() => instant);

    const now = clock.now();

    expect(now).toBe(instant);
  });

  it("da el día y el instante del mismo reloj", () => {
    const clock = createClock(() => new Date("2026-12-01T02:30:00Z"));

    const parts = { today: clock.today(), now: clock.now().toISOString() };

    expect(parts).toEqual({ today: "2026-11-30", now: "2026-12-01T02:30:00.000Z" });
  });

  it("el reloj de la app da un instante real", () => {
    const before = Date.now();

    const now = appClock.now().getTime();

    expect(now).toBeGreaterThanOrEqual(before);
  });
});
