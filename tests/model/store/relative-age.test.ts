import { describe, expect, it } from "vitest";

import { relativeAge } from "@/model/store/relative-age";

const NOW = { instant: "2026-11-30T15:00:00.000Z", day: "2026-11-30" };

describe("relativeAge", () => {
  it("dice «hace un momento» a los 2 minutos", () => {
    const at = { instant: "2026-11-30T14:58:00.000Z", day: "2026-11-30" };

    const age = relativeAge(at, NOW);

    expect(age).toEqual({ kind: "moment" });
  });

  it("cuenta los minutos a los 40 minutos", () => {
    const at = { instant: "2026-11-30T14:20:00.000Z", day: "2026-11-30" };

    const age = relativeAge(at, NOW);

    expect(age).toEqual({ kind: "minutes", value: 40 });
  });

  it("cuenta las horas dentro del mismo día", () => {
    const at = { instant: "2026-11-30T12:30:00.000Z", day: "2026-11-30" };

    const age = relativeAge(at, NOW);

    expect(age).toEqual({ kind: "hours", value: 2 });
  });

  it("dice «ayer» a las 23 h vistas hoy a la 1 h, aunque pasaron 2 horas", () => {
    const at = { instant: "2026-11-30T02:00:00.000Z", day: "2026-11-29" };
    const now = { instant: "2026-11-30T04:00:00.000Z", day: "2026-11-30" };

    const age = relativeAge(at, now);

    expect(age).toEqual({ kind: "yesterday" });
  });

  it("da la fecha cuando pasaron 5 días", () => {
    const at = { instant: "2026-11-25T15:00:00.000Z", day: "2026-11-25" };

    const age = relativeAge(at, NOW);

    expect(age).toEqual({ kind: "date", date: "2026-11-25" });
  });

  it("dice «hace un momento» si el instante quedó apenas en el futuro", () => {
    const at = { instant: "2026-11-30T15:00:05.000Z", day: "2026-11-30" };

    const age = relativeAge(at, NOW);

    expect(age).toEqual({ kind: "moment" });
  });
});
