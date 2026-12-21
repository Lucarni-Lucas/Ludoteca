import { describe, expect, it } from "vitest";

import { noticeTexts } from "@/i18n/notice-texts";

const CHARGE = {
  kind: "charge" as const,
  key: "gp:2025-11-18",
  name: "Game Pass",
  date: "2025-11-18",
  daysLeft: 3,
  price: 1000,
  currency: "ARS",
};
const EPIC = {
  kind: "epic_free" as const,
  key: "ns:oferta:2025-12-11T15:00:00.000Z",
  gameId: "fp",
  title: "Frostpunk",
  lastDay: "2025-12-18",
  storeUrl: "https://store.epicgames.com/p/frostpunk",
};

describe("noticeTexts", () => {
  it("Tres días antes", () => {
    const texts = noticeTexts("es");

    const payload = texts.subscription(CHARGE);

    expect(payload).toEqual({
      title: "Game Pass te cobra ARS 1000 en 3 días",
      body: "El 18 nov",
      url: "/subscriptions",
      tag: "charge:gp:2025-11-18",
    });
  });

  it("Cobro sin precio", () => {
    const texts = noticeTexts("es");

    const payload = texts.subscription({ ...CHARGE, price: null });

    expect(payload.title).toBe("Game Pass te cobra en 3 días");
  });

  it("dice «hoy» con 0 días y «en 1 día» con uno", () => {
    const texts = noticeTexts("es");

    const titles = [texts.subscription({ ...CHARGE, daysLeft: 0 }).title, texts.subscription({ ...CHARGE, daysLeft: 1 }).title];

    expect(titles).toEqual(["Game Pass te cobra ARS 1000 hoy", "Game Pass te cobra ARS 1000 en 1 día"]);
  });

  it("Siete días antes", () => {
    const texts = noticeTexts("es");

    const payload = texts.subscription({ kind: "expiry", key: "ubi:2025-11-22", name: "Ubisoft+", date: "2025-11-22", daysLeft: 7 });

    expect(payload).toMatchObject({ title: "Ubisoft+ vence en 7 días y no se renueva", body: "El 22 nov", url: "/subscriptions" });
  });

  it("Juego deseado gratis", () => {
    const texts = noticeTexts("es");

    const payload = texts.epicFree(EPIC);

    expect(payload).toEqual({
      title: "Frostpunk está gratis en Epic Games hasta el jue 18 dic",
      body: "Tocá para verlo en Epic",
      url: "https://store.epicgames.com/p/frostpunk",
      tag: "epic_free:ns:oferta:2025-12-11T15:00:00.000Z",
    });
  });

  it("en inglés, con el precio con punto decimal", () => {
    const texts = noticeTexts("en");

    const titles = [texts.subscription({ ...CHARGE, price: 12.5, currency: "USD" }).title, texts.epicFree(EPIC).title];

    expect(titles).toEqual(["Game Pass charges you USD 12.50 in 3 days", "Frostpunk is free on Epic Games until Thu, Dec 18"]);
  });

  it("Notificación de prueba", () => {
    const texts = noticeTexts("es");

    const payload = texts.test();

    expect(payload).toMatchObject({ title: "Las notificaciones de Tukiteca andan", url: "/settings/notices" });
  });
});
