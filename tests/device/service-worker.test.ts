import { describe, expect, it, vi } from "vitest";

import { CLAIM_PAGES_MESSAGE, requestServiceWorkerControl } from "@/device/service-worker";

const CONTROLLER = {} as ServiceWorker;

function fakeContainer({ controller = null }: { controller?: ServiceWorker | null } = {}) {
  const postMessage = vi.fn();
  const container = { controller, ready: Promise.resolve({ active: { postMessage } }) };
  return { container: container as unknown as { controller: ServiceWorker | null } & ServiceWorkerContainer, postMessage };
}

describe("requestServiceWorkerControl", () => {
  it("le pide al service worker que tome una página que quedó afuera", async () => {
    const { container, postMessage } = fakeContainer();

    await requestServiceWorkerControl(container);

    expect(postMessage).toHaveBeenCalledExactlyOnceWith(CLAIM_PAGES_MESSAGE);
  });

  it("no pide nada si la página ya tiene service worker", async () => {
    const { container, postMessage } = fakeContainer({ controller: CONTROLLER });

    await requestServiceWorkerControl(container);

    expect(postMessage).not.toHaveBeenCalled();
  });

  it("no pide nada si el service worker la toma mientras termina de activarse", async () => {
    const { container, postMessage } = fakeContainer();

    const requested = requestServiceWorkerControl(container);
    Object.assign(container, { controller: CONTROLLER });
    await requested;

    expect(postMessage).not.toHaveBeenCalled();
  });

  it("no hace nada si el navegador no tiene service workers", async () => {
    await expect(requestServiceWorkerControl(undefined)).resolves.toBeUndefined();
  });
});
