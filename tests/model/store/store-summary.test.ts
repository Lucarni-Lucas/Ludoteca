import { describe, expect, it } from "vitest";

import { type StoreCopyRow, summarizeStores } from "@/model/store/stores-overview";

function row(values: Partial<StoreCopyRow>): StoreCopyRow {
  return { storeId: "epic", libraryGameId: "g1", hidden: false, current: true, imported: true, createdOn: "2026-11-12", ...values };
}

describe("summarizeStores", () => {
  it("cuenta los juegos visibles con copias vigentes y toma el día de la última importada", () => {
    const rows = [
      row({ libraryGameId: "g1", createdOn: "2026-11-02" }),
      row({ libraryGameId: "g2", createdOn: "2026-11-12" }),
      row({ libraryGameId: "g3", imported: false, createdOn: "2026-11-20" }),
    ];

    const summaries = summarizeStores(rows);

    expect(summaries).toEqual([{ storeId: "epic", visibleGames: 3, hasCurrentCopies: true, lastImportedOn: "2026-11-12" }]);
  });

  it("no cuenta los ocultos, pero la tienda sigue teniendo copias", () => {
    const rows = [row({ hidden: true })];

    const summaries = summarizeStores(rows);

    expect(summaries).toEqual([{ storeId: "epic", visibleGames: 0, hasCurrentCopies: true, lastImportedOn: "2026-11-12" }]);
  });

  it("cuenta una vez un juego con dos copias en la misma tienda", () => {
    const rows = [row({ libraryGameId: "g1" }), row({ libraryGameId: "g1", imported: false })];

    const summaries = summarizeStores(rows);

    expect(summaries[0].visibleGames).toBe(1);
  });

  it("no cuenta las copias «Ya no lo tengo» ni su fecha de importación", () => {
    const rows = [row({ current: false, createdOn: "2026-11-25" }), row({ storeId: "itch", imported: false })];

    const summaries = summarizeStores(rows);

    expect(summaries).toEqual([
      { storeId: "epic", visibleGames: 0, hasCurrentCopies: false, lastImportedOn: null },
      { storeId: "itch", visibleGames: 1, hasCurrentCopies: true, lastImportedOn: null },
    ]);
  });
});
