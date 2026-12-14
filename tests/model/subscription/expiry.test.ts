import { describe, expect, it } from "vitest";

import { prepaidProgress, settleExpiry } from "@/model/subscription/expiry";

import { prepaid } from "./fixtures";

const NOTICE_DAYS = 7;

describe("prepaidProgress", () => {
  it("Trackmania por un año", () => {
    const trackmania = prepaid({ startedOn: "2026-01-14", expiresOn: "2027-01-14" });

    const progress = prepaidProgress(trackmania, "2026-11-05", NOTICE_DAYS);

    expect(progress.daysLeft).toBe(70);
    expect(Math.round(progress.remaining * 100)).toBe(19);
    expect(progress.soon).toBe(false);
  });

  it("Faltan pocos días", () => {
    const ubisoft = prepaid({ expiresOn: "2025-11-22" });

    const progress = prepaidProgress(ubisoft, "2025-11-17", NOTICE_DAYS);

    expect(progress).toMatchObject({ daysLeft: 5, soon: true });
  });

  it("con exactamente los días del aviso ya vence pronto", () => {
    const ubisoft = prepaid({ expiresOn: "2025-11-22" });

    const progress = prepaidProgress(ubisoft, "2025-11-15", NOTICE_DAYS);

    expect(progress).toMatchObject({ daysLeft: 7, soon: true });
  });

  it("la barra está llena el primer día y vacía el día del vencimiento", () => {
    const ubisoft = prepaid({ startedOn: "2025-10-23", expiresOn: "2025-11-22" });

    const first = prepaidProgress(ubisoft, "2025-10-23", NOTICE_DAYS);
    const last = prepaidProgress(ubisoft, "2025-11-22", NOTICE_DAYS);

    expect([first.remaining, last.remaining]).toEqual([1, 0]);
  });
});

describe("settleExpiry", () => {
  it("el mismo día del vencimiento sigue activa", () => {
    const ubisoft = prepaid({ expiresOn: "2025-11-22" });

    const endedOn = settleExpiry(ubisoft, "2025-11-22");

    expect(endedOn).toBeNull();
  });

  it("el día siguiente termina con la fecha del vencimiento", () => {
    const ubisoft = prepaid({ expiresOn: "2025-11-22" });

    const endedOn = settleExpiry(ubisoft, "2025-11-23");

    expect(endedOn).toBe("2025-11-22");
  });

  it("una que ya terminó no vuelve a terminar", () => {
    const ubisoft = prepaid({ expiresOn: "2025-11-22", endedOn: "2025-11-10" });

    const endedOn = settleExpiry(ubisoft, "2025-11-30");

    expect(endedOn).toBeNull();
  });
});
