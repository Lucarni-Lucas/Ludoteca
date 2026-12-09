import { describe, expect, it } from "vitest";

import { isOwned, ownershipVerdict } from "@/model/copy/ownership";

import { buildCopy } from "../game/library-fixtures";

describe("isOwned", () => {
  it("Gratis cuenta como propio", () => {
    const copies = [buildCopy({ storeName: "Epic Games", kind: "free" })];

    const owned = isOwned(copies);

    expect(owned).toBe(true);
  });

  it("Otro cuenta como propio", () => {
    const copies = [buildCopy({ kind: "other", kindDetail: "Regalo" })];

    const owned = isOwned(copies);
    const verdict = ownershipVerdict(copies);

    expect(owned).toBe(true);
    expect(verdict.kind).toBe("owned");
  });

  it("no cuenta como propio una copia Comprado marcada «Ya no lo tengo»", () => {
    const copies = [buildCopy({ lostAt: "2026-01-01", lostReason: "sold" })];

    const owned = isOwned(copies);

    expect(owned).toBe(false);
  });

  it("no cuenta como propio con solo copias Familia y Suscripción", () => {
    const copies = [buildCopy({ kind: "family" }), buildCopy({ kind: "subscription", storeName: "Game Pass" })];

    const owned = isOwned(copies);

    expect(owned).toBe(false);
  });
});

describe("ownershipVerdict", () => {
  it("Propio", () => {
    const steam = buildCopy({ id: "hades-steam" });

    const verdict = ownershipVerdict([steam]);

    expect(verdict).toEqual({ kind: "owned", copy: steam });
  });

  it("Prestado por la familia", () => {
    const family = buildCopy({ id: "portal-familia", kind: "family" });

    const verdict = ownershipVerdict([family]);

    expect(verdict).toEqual({ kind: "family", copy: family });
  });

  it("Por suscripción", () => {
    const gamePass = buildCopy({ id: "forza", storeName: "Game Pass", kind: "subscription" });

    const verdict = ownershipVerdict([gamePass]);

    expect(verdict).toEqual({ kind: "subscription", copy: gamePass });
  });

  it("Ya no lo tiene", () => {
    const gamePass = buildCopy({
      id: "ori",
      storeName: "Game Pass",
      kind: "subscription",
      lostAt: "2026-03-01",
      lostReason: "subscription_ended",
    });

    const verdict = ownershipVerdict([gamePass]);

    expect(verdict).toEqual({ kind: "lost", copy: gamePass });
  });

  it("En la biblioteca sin copias", () => {
    const verdict = ownershipVerdict([]);

    expect(verdict).toEqual({ kind: "none" });
  });

  it("una copia propia marcada y una Familia vigente da «Prestado por tu familia»", () => {
    const sold = buildCopy({ id: "vendida", lostAt: "2026-01-01", lostReason: "sold" });
    const family = buildCopy({ id: "familia", kind: "family" });

    const verdict = ownershipVerdict([sold, family]);

    expect(verdict).toEqual({ kind: "family", copy: family });
  });

  it("Familia y Suscripción vigentes da «Prestado por tu familia»", () => {
    const subscription = buildCopy({ id: "suscripcion", kind: "subscription", storeName: "Game Pass" });
    const family = buildCopy({ id: "familia", kind: "family" });

    const verdict = ownershipVerdict([subscription, family]);

    expect(verdict).toEqual({ kind: "family", copy: family });
  });

  it("una Suscripción marcada y una Familia marcada da «Ya no lo tenés» con la última que perdió", () => {
    const subscription = buildCopy({
      id: "suscripcion",
      kind: "subscription",
      storeName: "Game Pass",
      lostAt: "2026-05-01",
      lostReason: "subscription_ended",
    });
    const family = buildCopy({ id: "familia", kind: "family", lostAt: "2026-02-01", lostReason: "left_family" });

    const verdict = ownershipVerdict([family, subscription]);

    expect(verdict).toEqual({ kind: "lost", copy: subscription });
  });

  it("con una propia vigente justifica el veredicto con esa copia aunque haya otras antes", () => {
    const family = buildCopy({ id: "familia", kind: "family" });
    const free = buildCopy({ id: "epic", kind: "free", storeName: "Epic Games" });

    const verdict = ownershipVerdict([family, free]);

    expect(verdict).toEqual({ kind: "owned", copy: free });
  });
});
