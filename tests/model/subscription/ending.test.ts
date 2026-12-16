import { describe, expect, it } from "vitest";

import {
  copiesMarkedByEnd,
  gamesLostByEnd,
  type LinkedCopy,
  planEnd,
  planReactivation,
} from "@/model/subscription/ending";
import {
  ReactivationDateNotFutureError,
  SubscriptionNotActiveError,
  SubscriptionNotEndedError,
} from "@/model/subscription/errors";

import { prepaid, renewing } from "./fixtures";

const ENDED_ON = "2025-11-20";

function linked(copyId: string, overrides: Partial<LinkedCopy> = {}): LinkedCopy {
  return { copyId, gameId: `juego-${copyId}`, subscriptionId: "game-pass", lostAt: null, lostReason: null, ...overrides };
}

describe("planEnd", () => {
  it("Cancelar Game Pass", () => {
    const gamePass = renewing();
    const ori = linked("ori");

    const plan = planEnd(gamePass, [ori], ENDED_ON);

    expect(plan).toEqual({ endedOn: ENDED_ON, lostCopyIds: ["ori"] });
  });

  it("Salió del catálogo", () => {
    const gamePass = renewing();
    const hiFiRush = linked("hi-fi-rush", { lostAt: "2025-10-01", lostReason: "left_catalog" });

    const plan = planEnd(gamePass, [hiFiRush, linked("ori")], ENDED_ON);
    const recovered = planReactivation({ ...gamePass, endedOn: ENDED_ON }, [hiFiRush], null, "2025-12-01");

    expect(plan.lostCopyIds).toEqual(["ori"]);
    expect(recovered.recoveredCopyIds).toEqual([]);
    expect(hiFiRush.subscriptionId).toBe("game-pass");
  });

  it("no termina una que ya terminó", () => {
    const gamePass = renewing({ endedOn: "2025-10-01" });

    const plan = () => planEnd(gamePass, [], ENDED_ON);

    expect(plan).toThrow(SubscriptionNotActiveError);
  });
});

describe("planReactivation", () => {
  it("Volver a Game Pass", () => {
    const gamePass = renewing({ endedOn: ENDED_ON });
    const ori = linked("ori", { lostAt: ENDED_ON, lostReason: "subscription_ended" });

    const plan = planReactivation(gamePass, [ori], null, "2025-12-01");

    expect(plan).toEqual({ recoveredCopyIds: ["ori"], expiresOn: null });
  });

  it("no devuelve una copia marcada a mano otro día con «Terminó la suscripción»", () => {
    const gamePass = renewing({ endedOn: ENDED_ON });
    const marcadaAntes = linked("halo", { lostAt: "2025-09-01", lostReason: "subscription_ended" });

    const plan = planReactivation(gamePass, [marcadaAntes], null, "2025-12-01");

    expect(plan.recoveredCopyIds).toEqual([]);
  });

  it("una que no se renueva pide un vencimiento posterior a hoy", () => {
    const ubisoft = prepaid({ endedOn: "2025-11-22" });

    const withToday = () => planReactivation(ubisoft, [], "2025-12-01", "2025-12-01");
    const withFuture = planReactivation(ubisoft, [], "2025-12-31", "2025-12-01");

    expect(withToday).toThrow(ReactivationDateNotFutureError);
    expect(withFuture.expiresOn).toBe("2025-12-31");
  });

  it("no reactiva una que sigue activa", () => {
    const gamePass = renewing();

    const plan = () => planReactivation(gamePass, [], null, "2025-12-01");

    expect(plan).toThrow(SubscriptionNotEndedError);
  });
});

describe("gamesLostByEnd", () => {
  it("cuenta cada juego una vez aunque tenga dos copias marcadas", () => {
    const gamePass = renewing({ endedOn: ENDED_ON });
    const marked = { lostAt: ENDED_ON, lostReason: "subscription_ended" as const };
    const copies = [linked("ori-1", { ...marked, gameId: "ori" }), linked("ori-2", { ...marked, gameId: "ori" })];

    const count = gamesLostByEnd(gamePass, copies);

    expect(count).toBe(1);
    expect(copiesMarkedByEnd(gamePass, copies)).toHaveLength(2);
  });
});
