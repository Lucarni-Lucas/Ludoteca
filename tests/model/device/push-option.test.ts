import { describe, expect, it } from "vitest";

import { type PushContext, pushOption } from "@/model/device/push-option";

const DESKTOP: PushContext = {
  configured: true,
  supported: true,
  ios: false,
  standalone: false,
  permission: "default",
  subscribed: false,
};

describe("pushOption", () => {
  it("iPhone sin instalar", () => {
    const context = { ...DESKTOP, ios: true, supported: false };

    const option = pushOption(context);

    expect(option).toBe("iosInstall");
  });

  it("Permiso negado", () => {
    const context = { ...DESKTOP, permission: "denied" as const };

    const option = pushOption(context);

    expect(option).toBe("denied");
  });

  it("sin la clave pública no está configurado aunque el navegador pueda", () => {
    const context = { ...DESKTOP, configured: false };

    const option = pushOption(context);

    expect(option).toBe("notConfigured");
  });

  it("un iPhone con la app instalada y el permiso dado recibe los avisos", () => {
    const context = { ...DESKTOP, ios: true, standalone: true, permission: "granted" as const, subscribed: true };

    const option = pushOption(context);

    expect(option).toBe("on");
  });

  it("un navegador sin PushManager no permite notificaciones", () => {
    const context = { ...DESKTOP, supported: false };

    const option = pushOption(context);

    expect(option).toBe("unsupported");
  });

  it("con el permiso dado y sin suscripción ofrece activarlos", () => {
    const context = { ...DESKTOP, permission: "granted" as const };

    const option = pushOption(context);

    expect(option).toBe("off");
  });
});
