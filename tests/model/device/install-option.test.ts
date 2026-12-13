import { describe, expect, it } from "vitest";

import { installOption, isAppleMobile } from "@/model/device/install-option";

const IPHONE_SAFARI =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const IPAD_AS_MAC =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15";
const ANDROID_CHROME =
  "Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36";

describe("installOption", () => {
  it("no ofrece nada si ya está instalada", () => {
    const context = { standalone: true, ios: false, canPrompt: false };

    const option = installOption(context);

    expect(option).toBe("installed");
  });

  it("da «instalada» aunque el navegador haya mandado el evento", () => {
    const context = { standalone: true, ios: false, canPrompt: true };

    const option = installOption(context);

    expect(option).toBe("installed");
  });

  it("ofrece el botón si hay evento guardado", () => {
    const context = { standalone: false, ios: false, canPrompt: true };

    const option = installOption(context);

    expect(option).toBe("prompt");
  });

  it("da los pasos en iPhone", () => {
    const context = { standalone: false, ios: true, canPrompt: false };

    const option = installOption(context);

    expect(option).toBe("iosSteps");
  });

  it("dice en qué navegadores se instala si no hay evento ni es iPhone", () => {
    const context = { standalone: false, ios: false, canPrompt: false };

    const option = installOption(context);

    expect(option).toBe("unsupported");
  });
});

describe("isAppleMobile", () => {
  it("reconoce un iPhone con Safari", () => {
    const device = { userAgent: IPHONE_SAFARI, maxTouchPoints: 5 };

    const result = isAppleMobile(device);

    expect(result).toBe(true);
  });

  it("reconoce un iPad que se presenta como Mac, por la pantalla táctil", () => {
    const device = { userAgent: IPAD_AS_MAC, maxTouchPoints: 5 };

    const result = isAppleMobile(device);

    expect(result).toBe(true);
  });

  it("no confunde una Mac con un iPad", () => {
    const device = { userAgent: IPAD_AS_MAC, maxTouchPoints: 0 };

    const result = isAppleMobile(device);

    expect(result).toBe(false);
  });

  it("no toma Android por iPhone", () => {
    const device = { userAgent: ANDROID_CHROME, maxTouchPoints: 5 };

    const result = isAppleMobile(device);

    expect(result).toBe(false);
  });
});
