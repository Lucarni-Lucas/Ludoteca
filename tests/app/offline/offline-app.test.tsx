// @vitest-environment jsdom
// La página sin conexión es un componente de cliente: corre en jsdom aunque viva en tests/app (proyecto node).
import "../../setup-dom";

import { act, screen } from "@testing-library/react";
import { IDBFactory } from "fake-indexeddb";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { OfflineApp } from "@/app/offline/offline-app";
import { createOfflineStore, type OfflineStore } from "@/device/offline-store";

import { buildSnapshot, HADES_ID, hadesDetail } from "../../device/device-fixtures";
import { renderWithIntl } from "../../i18n/render-with-intl";

const location = vi.hoisted(() => ({ pathname: "/library", search: "" }));

vi.mock("next/navigation", () => ({
  usePathname: () => location.pathname,
  useSearchParams: () => new URLSearchParams(location.search),
}));

const NO_DATA = "No hay datos de tu biblioteca en este dispositivo. Para usar Ludoteca sin conexión, abrila una vez con conexión.";
const DETAIL_MISSING =
  "El diario y la reseña de este juego no están guardados en este dispositivo. Para verlos sin conexión, abrí la ficha una vez con conexión.";

beforeAll(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    },
  );
});

beforeEach(() => {
  location.pathname = "/library";
  location.search = "";
  window.history.replaceState(null, "", "/library");
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
  vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));
});

afterEach(() => {
  vi.restoreAllMocks();
});

function newStore(): OfflineStore {
  return createOfflineStore(new IDBFactory());
}

function visit(pathname: string) {
  location.pathname = pathname;
  window.history.replaceState(null, "", pathname);
}

describe("OfflineApp", () => {
  it("Ficha abierta antes: Hades con su diario y su reseña", async () => {
    const store = newStore();
    await store.saveSnapshot(buildSnapshot());
    await store.saveGameDetail(hadesDetail());
    visit(`/games/${HADES_ID}`);

    renderWithIntl(<OfflineApp store={store} />);

    expect(await screen.findByRole("heading", { name: "Hades" })).toBeInTheDocument();
    expect(await screen.findByText("Llegué a Elysium")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Tu reseña" })).toHaveValue("Cada muerte suma algo.");
    expect(screen.queryByText(DETAIL_MISSING)).not.toBeInTheDocument();
  });

  it("Ficha nunca abierta: estado, puntaje, horas, copias y etiquetas, y el aviso en lugar del diario y la reseña", async () => {
    const store = newStore();
    await store.saveSnapshot(buildSnapshot());
    visit(`/games/${HADES_ID}`);

    renderWithIntl(<OfflineApp store={store} />);

    expect(await screen.findByText(DETAIL_MISSING)).toBeInTheDocument();
    expect(screen.getByText("Jugando")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Puntaje" })).toHaveValue("9.0");
    expect(screen.getAllByText(/40 h/).length).toBeGreaterThan(0);
    expect(screen.getByText("Steam")).toBeInTheDocument();
    expect(screen.getByText("roguelike")).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Tu reseña" })).not.toBeInTheDocument();
    expect(screen.queryByText("Diario")).not.toBeInTheDocument();
  });

  it("muestra la biblioteca de la copia con el aviso de arriba", async () => {
    const store = newStore();
    await store.saveSnapshot(buildSnapshot());

    renderWithIntl(<OfflineApp store={store} />);

    expect(await screen.findByText("Hades")).toBeInTheDocument();
    expect(screen.getByText(/^Sin conexión · Datos de /)).toBeInTheDocument();
  });

  it("sin copia muestra que no hay datos, sin la navegación", async () => {
    const store = newStore();

    renderWithIntl(<OfflineApp store={store} />);

    expect(await screen.findByText(NO_DATA)).toBeInTheDocument();
    expect(screen.getByText("Sin conexión. Para guardar cambios necesitás conexión.")).toBeInTheDocument();
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });

  it("con la copia en inglés, la pantalla está en inglés", async () => {
    const store = newStore();
    await store.saveSnapshot(buildSnapshot({ locale: "en" }));

    renderWithIntl(<OfflineApp store={store} />);

    expect(await screen.findByText(/^Offline · Data from /)).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Main" })).toBeInTheDocument();
  });

  it("la ficha de un juego que no está en la copia muestra el «no encontrado» de siempre", async () => {
    const store = newStore();
    await store.saveSnapshot(buildSnapshot());
    visit("/games/00000000-0000-4000-8000-000000000000");

    renderWithIntl(<OfflineApp store={store} />);

    expect(await screen.findByRole("heading", { name: "No encontramos este juego" })).toBeInTheDocument();
  });

  it("Agregar muestra el panel «necesita conexión»", async () => {
    const store = newStore();
    await store.saveSnapshot(buildSnapshot());
    visit("/add");

    renderWithIntl(<OfflineApp store={store} />);

    expect(
      await screen.findByText("Esta pantalla necesita conexión. Cuando vuelva, se actualiza sola."),
    ).toBeInTheDocument();
  });

  it("Otro nombre sin señal: «GTA 5» da el veredicto de Grand Theft Auto V con la copia guardada", async () => {
    const store = newStore();
    await store.saveSnapshot(buildSnapshot());
    visit("/check");
    location.search = "q=GTA+5";

    renderWithIntl(<OfflineApp store={store} />);

    expect(await screen.findByRole("heading", { name: "Grand Theft Auto V" })).toBeInTheDocument();
  });
});

describe("OfflineApp en una página lenta", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("Página lenta: con señal muestra la copia con su aviso, prueba a los 10 s y se recarga cuando responde", async () => {
    const store = newStore();
    await store.saveSnapshot(buildSnapshot());
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
    const reconnect = { probe: vi.fn(async () => true), reload: vi.fn() };
    // Solo setTimeout, y avanzando también con el reloj real: IndexedDB falsa sigue respondiendo.
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"], shouldAdvanceTime: true });
    renderWithIntl(<OfflineApp store={store} reconnect={reconnect} />);
    const banner = await screen.findByText(/^No pudimos cargar los datos nuevos · Datos de /);

    await act(() => vi.advanceTimersByTimeAsync(10_000));

    expect(banner).toHaveTextContent("Volvemos a intentar en unos segundos.");
    expect(screen.queryByText(/Sin conexión/)).not.toBeInTheDocument();
    expect(screen.getByText("Hades")).toBeInTheDocument();
    expect(reconnect.reload).toHaveBeenCalledOnce();
  });

  it("en una página lenta «Cambiar estado» sigue deshabilitado", async () => {
    const store = newStore();
    await store.saveSnapshot(buildSnapshot());
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
    visit(`/games/${HADES_ID}`);

    renderWithIntl(<OfflineApp store={store} reconnect={{ probe: async () => false, reload: vi.fn() }} />);

    expect(await screen.findByRole("button", { name: "Cambiar estado" })).toBeDisabled();
  });
});
