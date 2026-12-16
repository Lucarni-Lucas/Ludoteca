import { describe, expect, it, vi } from "vitest";

import { NoticeDaysOutOfRangeError } from "@/model/account/errors";
import { DEFAULT_NOTICE_SETTINGS, type NoticeSettings } from "@/model/account/settings";
import { createNoticeSettingsService } from "@/service/account/settings-service";

const USER_ID = "usuario";

function build(initial: NoticeSettings | null = null) {
  let stored = initial ?? DEFAULT_NOTICE_SETTINGS;
  const settingsRepo = {
    findNoticeSettings: vi.fn(async () => stored),
    saveNoticeSettings: vi.fn(async (_userId: string, changes: Partial<NoticeSettings>) => {
      stored = { ...stored, ...changes };
    }),
  };
  return { service: createNoticeSettingsService({ settingsRepo }), settingsRepo };
}

describe("createNoticeSettingsService", () => {
  it("Usuario nuevo", async () => {
    const { service } = build();

    const settings = await service.getNoticeSettings(USER_ID);

    expect(settings).toMatchObject({ warnBeforeAddingOwned: false, notifyEpicFree: true });
  });

  it("Cambiar los días", async () => {
    const { service, settingsRepo } = build();

    const change = await service.setNoticeDays(USER_ID, "chargeNoticeDays", 5);

    expect(change).toBe("updated");
    expect(settingsRepo.saveNoticeSettings).toHaveBeenCalledWith(USER_ID, { chargeNoticeDays: 5 });
  });

  it("guardar lo mismo no escribe nada y lo dice", async () => {
    const { service, settingsRepo } = build();

    const change = await service.setNoticeDays(USER_ID, "expiryNoticeDays", 7);

    expect(change).toBe("unchanged");
    expect(settingsRepo.saveNoticeSettings).not.toHaveBeenCalled();
  });

  it("rechaza días fuera de rango sin guardar", async () => {
    const { service, settingsRepo } = build();

    const saving = service.setNoticeDays(USER_ID, "chargeNoticeDays", 61);

    await expect(saving).rejects.toBeInstanceOf(NoticeDaysOutOfRangeError);
    expect(settingsRepo.saveNoticeSettings).not.toHaveBeenCalled();
  });

  it("prende y apaga un interruptor", async () => {
    const { service } = build();

    const on = await service.setNoticeToggle(USER_ID, "warnBeforeAddingOwned", true);
    const again = await service.setNoticeToggle(USER_ID, "warnBeforeAddingOwned", true);

    expect([on, again]).toEqual(["updated", "unchanged"]);
    expect(await service.getNoticeSettings(USER_ID)).toMatchObject({ warnBeforeAddingOwned: true });
  });
});
