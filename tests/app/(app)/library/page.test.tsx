import { type ReactElement, Suspense, type SuspenseProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import LibraryPage from "@/app/(app)/library/page";
import { LibraryLoading } from "@/components/library/LibraryLoading";

const { listLibrary, requestHeaders } = vi.hoisted(() => ({
  listLibrary: vi.fn<() => Promise<readonly unknown[]>>(),
  requestHeaders: { current: {} as Record<string, string> },
}));

vi.mock("next/headers", () => ({ headers: async () => new Headers(requestHeaders.current) }));
vi.mock("@/security/session", () => ({ requireSessionUser: async () => ({ id: "ana", email: "", name: null }) }));
vi.mock("@/service/game/instance", () => ({ getLibraryService: () => ({ listLibrary }) }));
vi.mock("@/service/status/instance", () => ({ getStatusService: () => ({ listGrouped: async () => [] }) }));
vi.mock("@/service/account/instance", () => ({
  getPreferencesService: () => ({ getPreferences: async () => ({ showScoreLabel: false }) }),
}));
vi.mock("@/app/(app)/library/actions", () => ({ setHiddenAction: vi.fn() }));
vi.mock("@/app/(app)/library/duplicate-actions", () => ({ stopDuplicateWarningAction: vi.fn() }));

const A_MOMENT_MS = 20;

/** Pide la página con la base sin responder y dice si contestó igual o se quedó esperando. */
async function requestWhileLoading() {
  let answered: ReactElement<SuspenseProps> | null = null;
  const page = LibraryPage({ searchParams: Promise.resolve({}) }).then((element) => {
    answered = element as ReactElement<SuspenseProps>;
  });
  await new Promise((resolve) => setTimeout(resolve, A_MOMENT_MS));
  return { page, answered: () => answered };
}

describe("LibraryPage", () => {
  let release: () => void;

  beforeEach(() => {
    listLibrary.mockImplementation(
      () =>
        new Promise((resolve) => {
          release = () => resolve([]);
        }),
    );
  });

  it("navegando dentro de la app contesta enseguida, con la carga", async () => {
    requestHeaders.current = { "sec-fetch-dest": "empty" };

    const { answered } = await requestWhileLoading();

    expect(answered()?.type).toBe(Suspense);
    expect((answered()?.props.fallback as ReactElement).type).toBe(LibraryLoading);
  });

  it.each([
    ["al abrir o recargar", { "sec-fetch-dest": "document" }],
    ["con otro valor", { "sec-fetch-dest": "iframe" }],
    ["sin el encabezado", {}],
  ])("%s espera a que lleguen los juegos", async (_, headers) => {
    requestHeaders.current = headers;
    const { page, answered } = await requestWhileLoading();
    const beforeTheGames = answered();

    release();
    await page;

    expect(beforeTheGames).toBeNull();
    expect(answered()?.type).toBe(Suspense);
  });
});
