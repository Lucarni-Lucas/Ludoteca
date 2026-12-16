import { describe, expect, it } from "vitest";

import { ownedCopyWarning } from "@/model/copy/owned-warning";

import { buildCopy, buildGame } from "../game/library-fixtures";

const STEAM_HADES = buildCopy({ id: "hades-steam", storeName: "Steam", kind: "purchased", acquiredOn: "2021-11-10" });

describe("ownedCopyWarning", () => {
  it("Agregar algo que ya tiene", () => {
    const hades = buildGame({ title: "Hades", copies: [STEAM_HADES] });

    const warning = ownedCopyWarning(hades, "free", true);

    expect(warning).toEqual(STEAM_HADES);
  });

  it("Interruptor apagado", () => {
    const hades = buildGame({ title: "Hades", copies: [STEAM_HADES] });

    const warning = ownedCopyWarning(hades, "free", false);

    expect(warning).toBeNull();
  });

  it("Juego con el aviso de repetido apagado", () => {
    const stardew = buildGame({ title: "Stardew Valley", copies: [STEAM_HADES], warnDuplicate: false });

    const warning = ownedCopyWarning(stardew, "physical", true);

    expect(warning).toBeNull();
  });

  it("no avisa al agregar una copia Familia o Suscripción", () => {
    const hades = buildGame({ copies: [STEAM_HADES] });

    const warnings = [ownedCopyWarning(hades, "family", true), ownedCopyWarning(hades, "subscription", true)];

    expect(warnings).toEqual([null, null]);
  });

  it("no avisa si el juego solo tiene una copia Suscripción o una propia «Ya no lo tengo»", () => {
    const bySubscription = buildGame({ copies: [buildCopy({ kind: "subscription" })] });
    const sold = buildGame({ copies: [buildCopy({ lostAt: "2025-01-01", lostReason: "sold" })] });

    const warnings = [ownedCopyWarning(bySubscription, "purchased", true), ownedCopyWarning(sold, "purchased", true)];

    expect(warnings).toEqual([null, null]);
  });

  it("vacío en «Avisar si está repetido» cuenta como prendido", () => {
    const hades = buildGame({ copies: [STEAM_HADES], warnDuplicate: undefined });

    const warning = ownedCopyWarning(hades, "purchased", true);

    expect(warning).toEqual(STEAM_HADES);
  });
});
