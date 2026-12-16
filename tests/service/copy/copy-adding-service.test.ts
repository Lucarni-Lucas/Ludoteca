import { describe, expect, it, vi } from "vitest";

import { DEFAULT_NOTICE_SETTINGS } from "@/model/account/settings";
import { CopyNotSubscriptionError } from "@/model/copy/errors";
import { GameNotFoundError } from "@/model/game/errors";
import { SubscriptionNotActiveError } from "@/model/subscription/errors";
import type { Subscription } from "@/model/subscription/subscription";
import { createCopyAddingService } from "@/service/copy/copy-adding-service";

import { buildCopy, buildGame } from "../../model/game/library-fixtures";
import { renewing } from "../../model/subscription/fixtures";

const USER_ID = "usuario";
const STEAM_HADES = buildCopy({ id: "hades-steam", storeName: "Steam", kind: "purchased", acquiredOn: "2021-11-10" });
const EPIC_FREE = { store: { storeId: "epic" }, kind: "free" as const, acquiredOn: null, familyOwner: null };

function build({ warn = true, warnDuplicate = true, subscriptions = [] as readonly Subscription[] } = {}) {
  const hades = buildGame({ id: "hades", title: "Hades", copies: [STEAM_HADES], warnDuplicate });
  const copyService = { addCopy: vi.fn(async () => undefined) };
  const service = createCopyAddingService({
    copyService,
    gameRepo: { findById: vi.fn(async (_userId: string, gameId: string) => (gameId === "hades" ? hades : null)) },
    settingsRepo: { findNoticeSettings: vi.fn(async () => ({ ...DEFAULT_NOTICE_SETTINGS, warnBeforeAddingOwned: warn })) },
    subscriptionRepo: { findById: vi.fn(async (_userId: string, id: string) => subscriptions.find((value) => value.id === id) ?? null) },
  });
  return { service, copyService };
}

describe("createCopyAddingService", () => {
  it("Agregar algo que ya tiene", async () => {
    const { service, copyService } = build();

    const result = await service.addCopy(USER_ID, "hades", EPIC_FREE, false);

    expect(result).toEqual({ kind: "needs_confirmation", gameTitle: "Hades", owned: STEAM_HADES });
    expect(copyService.addCopy).not.toHaveBeenCalled();
  });

  it("con la confirmación la agrega", async () => {
    const { service, copyService } = build();

    const result = await service.addCopy(USER_ID, "hades", EPIC_FREE, true);

    expect(result).toEqual({ kind: "added" });
    expect(copyService.addCopy).toHaveBeenCalledWith(USER_ID, "hades", EPIC_FREE);
  });

  it("Interruptor apagado", async () => {
    const { service, copyService } = build({ warn: false });

    const result = await service.addCopy(USER_ID, "hades", EPIC_FREE, false);

    expect(result).toEqual({ kind: "added" });
    expect(copyService.addCopy).toHaveBeenCalled();
  });

  it("Juego con el aviso de repetido apagado", async () => {
    const { service, copyService } = build({ warnDuplicate: false });

    const result = await service.addCopy(USER_ID, "hades", { ...EPIC_FREE, kind: "physical" }, false);

    expect(result).toEqual({ kind: "added" });
    expect(copyService.addCopy).toHaveBeenCalled();
  });

  it("vincula una copia Suscripción nueva a una suscripción activa", async () => {
    const { service, copyService } = build({ subscriptions: [renewing({ id: "gp" })] });
    const input = { ...EPIC_FREE, kind: "subscription" as const, subscriptionId: "gp" };

    await service.addCopy(USER_ID, "hades", input, false);

    expect(copyService.addCopy).toHaveBeenCalledWith(USER_ID, "hades", input);
  });

  it("no vincula una copia de otro tipo ni a una suscripción terminada", async () => {
    const { service } = build({ warn: false, subscriptions: [renewing({ id: "gp", endedOn: "2025-10-01" })] });

    const notSubscription = service.addCopy(USER_ID, "hades", { ...EPIC_FREE, subscriptionId: "gp" }, false);
    const ended = service.addCopy(USER_ID, "hades", { ...EPIC_FREE, kind: "subscription", subscriptionId: "gp" }, false);

    await expect(notSubscription).rejects.toBeInstanceOf(CopyNotSubscriptionError);
    await expect(ended).rejects.toBeInstanceOf(SubscriptionNotActiveError);
  });

  it("un juego que no es del usuario da que no existe", async () => {
    const { service } = build();

    const adding = service.addCopy(USER_ID, "ajeno", EPIC_FREE, false);

    await expect(adding).rejects.toBeInstanceOf(GameNotFoundError);
  });
});
