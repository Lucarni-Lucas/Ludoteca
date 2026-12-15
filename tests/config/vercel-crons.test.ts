import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

type Cron = Readonly<{ path: string; schedule: string }>;

const { crons } = JSON.parse(readFileSync(path.resolve("vercel.json"), "utf8")) as { crons: readonly Cron[] };
// Argentina está siempre en UTC-3: no cambia de hora (`09` design.md §11).
const ARGENTINA_OFFSET_HOURS = -3;

/** La hora de Argentina en que arranca la ventana de una expresión diaria «0 H * * *»; en Hobby corre en esa hora. */
function argentinaHour(schedule: string): number {
  const [minute, hour, ...rest] = schedule.split(" ");
  expect([minute, ...rest]).toEqual(["0", "*", "*", "*"]);
  return Number(hour) + ARGENTINA_OFFSET_HOURS;
}

function scheduleOf(cronPath: string): string {
  return crons.find((cron) => cron.path === cronPath)?.schedule ?? "";
}

describe("los crons de vercel.json", () => {
  it("son tres, uno por día cada uno", () => {
    const paths = crons.map((cron) => cron.path);

    expect(paths).toEqual(["/api/cron/steam-sync", "/api/cron/notices", "/api/cron/epic-free"]);
  });

  it("Hora del aviso", () => {
    const hour = argentinaHour(scheduleOf("/api/cron/notices"));

    expect(hour).toBeGreaterThanOrEqual(9);
    expect(hour + 1).toBeLessThanOrEqual(11);
  });

  it("Hora del aviso de Epic", () => {
    const hour = argentinaHour(scheduleOf("/api/cron/epic-free"));

    expect(hour).toBeGreaterThanOrEqual(13);
    expect(hour + 1).toBeLessThanOrEqual(15);
  });
});
