import { describe, expect, it } from "vitest";

import { entry, EPIC, openReview, playniteItem } from "../../model/import/import-fixtures";
import { createFakeImportRepo, setup, USER_ID } from "./fakes";

describe("«Antes de agregar algo que ya tenés» en la importación", () => {
  it("Importación", async () => {
    // El interruptor no es una dependencia de la importación: con él prendido, confirmar no pregunta nada.
    const hades = entry("Hades", [playniteItem("Hades", EPIC, "hades")]);
    const library = [{ catalogGameId: hades.catalogGameId ?? "", libraryGameId: "game-hades", copies: [{ storeId: "steam", storeGameId: "1145360" }] }];
    const importRepo = createFakeImportRepo();
    importRepo.state.review = openReview([hades], library);
    const { service } = setup({ importRepo });

    const summary = await service.confirm(USER_ID);

    expect(summary).toMatchObject({ copies: 1 });
    expect(importRepo.state.confirmations[0].games[0].target).toEqual({ kind: "existing", libraryGameId: "game-hades" });
  });
});
