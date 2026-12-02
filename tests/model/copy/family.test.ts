import { describe, expect, it } from "vitest";

import { type FamilyCopyRef, familySummary, planFamilyExit } from "@/model/copy/family";

function familyCopy(title: string, values: Partial<FamilyCopyRef> = {}): FamilyCopyRef {
  return { copyId: `copy-${title}`, libraryGameId: `game-${title}`, title, kind: "family", lostAt: null, ...values };
}

describe("familySummary", () => {
  it("Con juegos prestados", () => {
    const copies = [familyCopy("Portal 2")];

    const summary = familySummary(copies);

    expect(summary).toEqual({ games: 1, shownTitles: ["Portal 2"], moreCount: 0 });
  });

  it("Sin juegos prestados", () => {
    const copies = [familyCopy("Portal 2", { lostAt: "2026-10-01" }), familyCopy("Hades", { kind: "purchased" })];

    const summary = familySummary(copies);

    expect(summary).toEqual({ games: 0, shownTitles: [], moreCount: 0 });
  });

  it("nombra tres juegos en orden alfabético y cuenta los otros dos", () => {
    const copies = ["Portal 2", "Celeste", "Inside", "Limbo", "Cuphead"].map((title) => familyCopy(title));

    const summary = familySummary(copies);

    expect(summary).toEqual({ games: 5, shownTitles: ["Celeste", "Cuphead", "Inside"], moreCount: 2 });
  });

  it("cuenta una vez un juego con dos copias Familia", () => {
    const copies = [familyCopy("Portal 2"), familyCopy("Portal 2", { copyId: "otra" })];

    const summary = familySummary(copies);

    expect(summary.games).toBe(1);
  });
});

describe("planFamilyExit", () => {
  it("Salida confirmada", () => {
    const copies = [familyCopy("Portal 2"), familyCopy("Hades", { kind: "purchased" })];

    const plan = planFamilyExit(copies, "2026-11-30");

    expect(plan).toEqual({
      copyIds: ["copy-Portal 2"],
      titles: ["Portal 2"],
      mark: { lostAt: "2026-11-30", lostReason: "left_family" },
    });
  });

  it("no incluye una copia Familia que ya estaba marcada «Ya no lo tengo»", () => {
    const copies = [familyCopy("Portal 2", { lostAt: "2025-05-01" })];

    const plan = planFamilyExit(copies, "2026-11-30");

    expect(plan.copyIds).toEqual([]);
  });
});
