import { describe, expect, it, vi } from "vitest";

import type { FamilyCopyRef } from "@/model/copy/family";
import type { SourceSummary } from "@/model/import/import-entry";
import type { MissingCopy, SyncNotice } from "@/model/store/steam-sync";
import type { SyncConnection } from "@/model/store/store-connection";
import type { StoreCopyRecord } from "@/model/store/stores-overview";
import { createStoreService } from "@/service/store/store-service";

import { FIXED_CLOCK, fakeStores, STEAM, syncConnection, TODAY } from "./fakes";

const USER = "user-a";
const EPIC = { id: "store-epic", name: "Epic Games", slug: "epic-games" };
const PORTAL: FamilyCopyRef = { copyId: "copy-portal", libraryGameId: "game-portal", title: "Portal 2", kind: "family", lostAt: null };

type Setup = Readonly<{
  connection?: SyncConnection | null;
  openSources?: readonly SourceSummary[];
  records?: readonly StoreCopyRecord[];
  family?: readonly FamilyCopyRef[];
  notices?: readonly SyncNotice[];
  missing?: readonly MissingCopy[];
  restored?: number;
}>;

function service({ connection = syncConnection(), openSources = [], records = [], family = [], notices = [], missing = [], restored = 1 }: Setup = {}) {
  const deps = {
    stores: fakeStores([STEAM, EPIC]),
    copies: {
      listStoreCopies: vi.fn(async () => records),
      listFamilyRefs: vi.fn(async () => family),
      leaveFamily: vi.fn(async () => undefined),
      undoLeaveFamily: vi.fn(async () => restored),
    },
    connections: {
      findForSync: vi.fn(async () => connection),
      dismissNotice: vi.fn(async () => undefined),
    },
    syncWriter: {
      listSyncNotices: vi.fn(async (_userId: string, _storeId: string, _since: string) => notices),
      listMissingCopies: vi.fn(async () => missing),
      disconnect: vi.fn(async () => undefined),
    },
    imports: { summarizeSources: vi.fn(async () => openSources) },
    clock: FIXED_CLOCK,
  };
  return { deps, stores: createStoreService(deps) };
}

describe("getStoresView", () => {
  it("arma los grupos, la tarjeta de Steam y el panel de la familia", async () => {
    const { stores } = service({
      connection: syncConnection({ lastSyncedAt: "2026-11-30T14:58:00.000Z" }),
      records: [
        { storeId: EPIC.id, libraryGameId: "g1", hidden: false, current: true, imported: true, createdAt: "2026-11-12T15:00:00.000Z" },
      ],
      family: [PORTAL],
      notices: [{ title: "Celeste", newGame: true }],
      missing: [{ copyId: "copy-elden", title: "Elden Ring" }],
    });

    const view = await stores.getStoresView(USER);

    expect(view.overview.synced.map((card) => card.store.name)).toEqual(["Steam"]);
    expect(view.overview.loaded).toEqual([expect.objectContaining({ store: EPIC, games: 1, lastImportedOn: "2026-11-12" })]);
    expect(view.steam).toEqual({
      lastSynced: { kind: "moment" },
      pendingImport: false,
      failure: null,
      notices: { newGames: ["Celeste"], newCopies: [] },
      missing: [{ copyId: "copy-elden", title: "Elden Ring" }],
    });
    expect(view.family).toEqual({ games: 1, shownTitles: ["Portal 2"], moreCount: 0 });
  });

  it("pasa la importación a día argentino aunque en UTC ya sea el siguiente", async () => {
    const { stores } = service({
      records: [{ storeId: EPIC.id, libraryGameId: "g1", hidden: false, current: true, imported: true, createdAt: "2026-11-13T02:30:00.000Z" }],
    });

    const view = await stores.getStoresView(USER);

    expect(view.overview.loaded[0].lastImportedOn).toBe("2026-11-12");
  });

  it("sin cuenta conectada no hay tarjeta de Steam", async () => {
    const { stores } = service({ connection: null });

    const view = await stores.getStoresView(USER);

    expect(view.steam).toBeNull();
    expect(view.overview.notConnected.map((store) => store.name)).toContain("Steam");
  });

  it("pide los avisos desde el último «Entendido»", async () => {
    const { deps, stores } = service({ connection: syncConnection({ noticeSeenAt: "2026-11-29T09:00:00.000Z" }) });

    await stores.getStoresView(USER);

    expect(deps.syncWriter.listSyncNotices).toHaveBeenCalledWith(USER, STEAM.id, "2026-11-29T09:00:00.000Z");
  });
});

describe("dismissSyncNotice", () => {
  it("guarda el «Entendido» de la cuenta de Steam", async () => {
    const { deps, stores } = service();

    await stores.dismissSyncNotice(USER);

    expect(deps.connections.dismissNotice).toHaveBeenCalledWith(USER, STEAM.id);
  });
});

describe("disconnectSteam", () => {
  it("Desconectar", async () => {
    const { deps, stores } = service();

    await stores.disconnectSteam(USER);

    expect(deps.syncWriter.disconnect).toHaveBeenCalledWith(USER, STEAM.id);
  });

  it("da SteamNotConnectedError sin cuenta conectada", async () => {
    const { deps, stores } = service({ connection: null });

    const request = stores.disconnectSteam(USER);

    await expect(request).rejects.toMatchObject({ code: "STEAM_NOT_CONNECTED" });
    expect(deps.syncWriter.disconnect).not.toHaveBeenCalled();
  });
});

describe("la familia", () => {
  it("Salida confirmada", async () => {
    const { deps, stores } = service({ family: [PORTAL] });

    const exit = await stores.leaveFamily(USER);

    expect(exit).toEqual({ copyIds: ["copy-portal"], titles: ["Portal 2"] });
    expect(deps.copies.leaveFamily).toHaveBeenCalledWith(USER, {
      copyIds: ["copy-portal"],
      titles: ["Portal 2"],
      mark: { lostAt: TODAY, lostReason: "left_family" },
    });
  });

  it("deshacer sin ninguna copia vigente da FamilyUndoNotFoundError", async () => {
    const { stores } = service({ restored: 0 });

    const request = stores.undoLeaveFamily(USER, ["copy-portal"]);

    await expect(request).rejects.toMatchObject({ code: "FAMILY_UNDO_NOT_FOUND" });
  });

  it("deshacer devuelve la pantalla actualizada", async () => {
    const { deps, stores } = service({ family: [PORTAL] });

    const view = await stores.undoLeaveFamily(USER, ["copy-portal"]);

    expect(deps.copies.undoLeaveFamily).toHaveBeenCalledWith(USER, ["copy-portal"]);
    expect(view.family.games).toBe(1);
  });
});

describe("el cartel de la importación pendiente", () => {
  const PENDING = [{ source: "steam" as const, itemCount: 1, lastReadAt: "2026-11-30T15:00:00.000Z" }];

  it("Importación pendiente", async () => {
    const { stores } = service({ connection: syncConnection({ initialLoadAt: null }), openSources: PENDING });

    const view = await stores.getStoresView(USER);

    expect(view.steam?.pendingImport).toBe(true);
  });

  it("Reconectar una cuenta ya importada", async () => {
    const { stores } = service({ connection: syncConnection({ initialLoadAt: null }), openSources: [] });

    const view = await stores.getStoresView(USER);

    expect(view.steam?.pendingImport).toBe(false);
  });

  it("con la carga inicial hecha no muestra el cartel aunque haya filas abiertas", async () => {
    const { stores } = service({ openSources: PENDING });

    const view = await stores.getStoresView(USER);

    expect(view.steam?.pendingImport).toBe(false);
  });
});
