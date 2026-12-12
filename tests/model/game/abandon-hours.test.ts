import { describe, expect, it } from "vitest";

import { planGameStatusChange } from "@/model/game/game-status";

import { buildCopy, buildGame, statusByKey } from "./library-fixtures";

const TODAY = "2026-12-10";
const FOURTEEN_HOURS = 14 * 60;

describe("horas al abandonar", () => {
  it("pasar GTA V con 14 h a «Abandonado» guarda 840 minutos", () => {
    const gta = buildGame({ title: "Grand Theft Auto V", status: statusByKey("playing"), manualPlayedMinutes: FOURTEEN_HOURS });

    const { plan } = planGameStatusChange(gta, statusByKey("abandoned"), TODAY);

    expect(plan?.entry).toEqual({ occurredOn: TODAY, fromStatusId: "playing", toStatusId: "abandoned", playedMinutes: 840 });
  });

  it("toma las horas de la tienda o de las sesiones, con la misma regla que la ficha", () => {
    const fromStore = buildGame({ status: statusByKey("playing"), copies: [buildCopy({ playtimeMinutes: 90 })] });
    const fromSessions = buildGame({ status: statusByKey("playing"), sessionMinutes: 45 });

    const plans = [fromStore, fromSessions].map((game) => planGameStatusChange(game, statusByKey("abandoned"), TODAY).plan);

    expect(plans.map((plan) => plan?.entry.playedMinutes)).toEqual([90, 45]);
  });

  it("pasar a «En pausa» no guarda horas", () => {
    const gta = buildGame({ status: statusByKey("playing"), manualPlayedMinutes: FOURTEEN_HOURS });

    const { plan } = planGameStatusChange(gta, statusByKey("paused"), TODAY);

    expect(plan?.entry).not.toHaveProperty("playedMinutes");
  });

  it("un juego sin horas no guarda nada", () => {
    const game = buildGame({ status: statusByKey("playing"), copies: [buildCopy({ playtimeMinutes: 0 })] });

    const { plan } = planGameStatusChange(game, statusByKey("abandoned"), TODAY);

    expect(plan?.entry).not.toHaveProperty("playedMinutes");
  });

  it("un «Abandonado» renombrado sigue guardándolas", () => {
    const renamed = { ...statusByKey("abandoned"), name: "Lo dejé" };
    const gta = buildGame({ status: statusByKey("playing"), manualPlayedMinutes: FOURTEEN_HOURS });

    const { plan } = planGameStatusChange(gta, renamed, TODAY);

    expect(plan?.entry.playedMinutes).toBe(840);
  });

  it("elegir «Abandonado» cuando ya está ahí no es un cambio", () => {
    const gta = buildGame({ status: statusByKey("abandoned"), manualPlayedMinutes: FOURTEEN_HOURS });

    const { plan } = planGameStatusChange(gta, statusByKey("abandoned"), TODAY);

    expect(plan).toBeNull();
  });
});
