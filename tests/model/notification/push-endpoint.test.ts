import { describe, expect, it } from "vitest";

import { isAllowedPushEndpoint } from "@/model/notification/push-endpoint";

const DEFAULT_HOSTS = ["fcm.googleapis.com", "push.services.mozilla.com", "push.apple.com", "notify.windows.com"];

describe("isAllowedPushEndpoint", () => {
  it("acepta los servicios de Chrome, Safari y Edge", () => {
    const endpoints = [
      "https://fcm.googleapis.com/fcm/send/abc",
      "https://web.push.apple.com/QGx",
      "https://wns2-bl2p.notify.windows.com/w/?token=abc",
    ];

    const allowed = endpoints.map((endpoint) => isAllowedPushEndpoint(endpoint, DEFAULT_HOSTS));

    expect(allowed).toEqual([true, true, true]);
  });

  it("rechaza http, un host que solo se parece, una IP privada y localhost fuera de la lista", () => {
    const endpoints = [
      "http://fcm.googleapis.com/fcm/send/abc",
      "https://evil-fcm.googleapis.com.example.com/x",
      "https://10.0.0.1/push",
      "http://localhost:4000/push",
      "no es una dirección",
    ];

    const allowed = endpoints.map((endpoint) => isAllowedPushEndpoint(endpoint, DEFAULT_HOSTS));

    expect(allowed).toEqual([false, false, false, false, false]);
  });

  it("acepta http en 127.0.0.1 solo si está en la lista", () => {
    const endpoint = "http://127.0.0.1:54393/push/celu";

    const withLoopback = isAllowedPushEndpoint(endpoint, ["127.0.0.1"]);
    const withDefaults = isAllowedPushEndpoint(endpoint, DEFAULT_HOSTS);

    expect([withLoopback, withDefaults]).toEqual([true, false]);
  });
});
