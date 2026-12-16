import { describe, expect, it } from "vitest";

import { NoticeDaysOutOfRangeError } from "@/model/account/errors";
import { DEFAULT_NOTICE_SETTINGS, noticeSettingsOf, validateNoticeDays } from "@/model/account/settings";

describe("ajustes de avisos", () => {
  it("Usuario nuevo", () => {
    const settings = null;

    const notices = noticeSettingsOf(settings);

    expect(notices).toEqual({
      chargeNoticeDays: 3,
      expiryNoticeDays: 7,
      warnBeforeAddingOwned: false,
      notifyEpicFree: true,
    });
    expect(notices).toEqual(DEFAULT_NOTICE_SETTINGS);
  });

  it("acepta 0 («el mismo día») y 60", () => {
    const limits = [0, 60];

    const valid = limits.map(validateNoticeDays);

    expect(valid).toEqual([0, 60]);
  });

  it("rechaza -1, 61 y 2,5", () => {
    const invalid = [-1, 61, 2.5];

    const results = invalid.map((days) => () => validateNoticeDays(days));

    results.forEach((validate) => expect(validate).toThrow(NoticeDaysOutOfRangeError));
  });
});
