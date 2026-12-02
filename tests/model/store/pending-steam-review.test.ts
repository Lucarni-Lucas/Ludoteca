import { describe, expect, it } from "vitest";

import { hasPendingSteamReview, needsImportConfirmation } from "@/model/store/steam-sync";

describe("hasPendingSteamReview", () => {
  it("hay algo pendiente si la revisión abierta tiene filas de Steam", () => {
    const sources = [{ source: "steam" as const, itemCount: 2 }];

    const pending = hasPendingSteamReview(sources);

    expect(pending).toBe(true);
  });

  it("no hay nada pendiente si la revisión abierta solo tiene otras fuentes", () => {
    const sources = [{ source: "ign" as const, itemCount: 5 }];

    const pending = hasPendingSteamReview(sources);

    expect(pending).toBe(false);
  });

  it("no hay nada pendiente sin revisión abierta", () => {
    const pending = hasPendingSteamReview([]);

    expect(pending).toBe(false);
  });
});

describe("needsImportConfirmation", () => {
  it.each([
    { initialLoadDone: false, pendingReview: true, expected: true },
    { initialLoadDone: false, pendingReview: false, expected: false },
    { initialLoadDone: true, pendingReview: true, expected: false },
  ])("con carga hecha $initialLoadDone y filas abiertas $pendingReview, el cartel es $expected", ({ initialLoadDone, pendingReview, expected }) => {
    const value = { initialLoadDone, pendingReview };

    const shown = needsImportConfirmation(value.initialLoadDone, value.pendingReview);

    expect(shown).toBe(expected);
  });
});
