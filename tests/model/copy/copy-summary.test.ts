import { describe, expect, it } from "vitest";

import { summarizeCopies } from "@/model/copy/copy";

import { buildCopy } from "../game/library-fixtures";

const EPIC = buildCopy({ id: "epic", storeName: "Epic Games", kind: "free" });
const STEAM = buildCopy({ id: "steam" });
const GAME_PASS_LOST = buildCopy({ id: "gp", storeName: "Game Pass", kind: "subscription", lostAt: "2026-01-01" });

describe("summarizeCopies", () => {
  it("con una copia vigente, dice la tienda", () => {
    const copies = [EPIC];

    const summary = summarizeCopies(copies);

    expect(summary).toEqual({ type: "store", store: "Epic Games" });
  });

  it("Dos copias: dice cuántas", () => {
    const copies = [EPIC, STEAM];

    const summary = summarizeCopies(copies);

    expect(summary).toEqual({ type: "count", count: 2 });
  });

  it("Juego sin copias", () => {
    const copies = [] as const;

    const summary = summarizeCopies(copies);

    expect(summary).toEqual({ type: "none" });
  });

  it("con todas perdidas, ya no lo tenés", () => {
    const copies = [GAME_PASS_LOST];

    const summary = summarizeCopies(copies);

    expect(summary).toEqual({ type: "lost" });
  });

  it("una perdida no cuenta al lado de una vigente", () => {
    const copies = [GAME_PASS_LOST, STEAM];

    const summary = summarizeCopies(copies);

    expect(summary).toEqual({ type: "store", store: "Steam" });
  });
});
