import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SteamTile } from "@/components/store/SteamTile";
import type { SteamCardView } from "@/model/store/steam-sync";

import { renderWithIntl } from "../../i18n/render-with-intl";
import { steamCard, storesView } from "./store-fixtures";

function renderTile(view: SteamCardView, overrides: Partial<Parameters<typeof SteamTile>[0]> = {}, locale: "es" | "en" = "es") {
  const card = storesView({}, view).overview.synced[0];
  const props = {
    card,
    view,
    syncing: false,
    busy: false,
    importHref: "/import?source=steam",
    onSync: vi.fn(),
    onDisconnect: vi.fn(),
    onDismiss: vi.fn(),
    onMarkLost: vi.fn(),
    ...overrides,
  };
  renderWithIntl(<SteamTile {...props} />, { locale });
  return props;
}

describe("SteamTile", () => {
  it("Sincronizar a pedido", async () => {
    const { onSync } = renderTile(steamCard({ lastSynced: { kind: "moment" } }));

    await userEvent.click(screen.getByRole("button", { name: /Sincronizar ahora/ }));

    expect(onSync).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("article", { name: "Steam" })).toHaveTextContent("hace un momento");
  });

  it.each([
    { age: { kind: "minutes", value: 40 } as const, es: "hace 40 min", en: "40 min ago" },
    { age: { kind: "hours", value: 2 } as const, es: "hace 2 h", en: "2 h ago" },
    { age: { kind: "yesterday" } as const, es: "ayer", en: "yesterday" },
    { age: { kind: "date", date: "2026-11-25" } as const, es: "el 25 nov", en: "on Nov 25" },
  ])("dice cuándo sincronizó: $es", ({ age, es, en }) => {
    renderTile(steamCard({ lastSynced: age }));
    renderTile(steamCard({ lastSynced: age }), {}, "en");

    const [spanish, english] = screen.getAllByRole("article");

    expect(spanish).toHaveTextContent(es);
    expect(english).toHaveTextContent(en);
  });

  it("dice que todavía no se sincronizó", () => {
    renderTile(steamCard({ lastSynced: null }));

    const card = screen.getByRole("article", { name: "Steam" });

    expect(card).toHaveTextContent("Todavía no se sincronizó");
  });

  it("Compra nueva sin jugar", async () => {
    const { onDismiss } = renderTile(steamCard({ notices: { newGames: ["Celeste"], newCopies: [] } }));

    await userEvent.click(screen.getByRole("button", { name: "Entendido" }));

    expect(screen.getByText("Sumamos 1 juego nuevo de Steam: Celeste")).toBeInTheDocument();
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("nombra tres juegos sumados y cuenta los demás, y las copias de juegos que ya estaban", () => {
    const notices = { newGames: ["Celeste", "Hades", "Inside", "Limbo", "Tunic"], newCopies: ["Sid Meier's Civilization VI"] };

    renderTile(steamCard({ notices }));

    expect(screen.getByText("Sumamos 5 juegos nuevos de Steam: Celeste, Hades, Inside y 2 más")).toBeInTheDocument();
    expect(screen.getByText("Y sumamos la copia de Steam a 1 juego que ya tenías: Sid Meier's Civilization VI")).toBeInTheDocument();
  });

  it("Steam caído", () => {
    renderTile(steamCard({ failure: "unavailable" }));

    const card = screen.getByRole("article", { name: "Steam" });

    expect(card).toHaveTextContent("No se pudo sincronizar, probamos de nuevo mañana");
  });

  it("con el perfil privado dice cómo hacerlo público", () => {
    renderTile(steamCard({ failure: "private" }));

    const card = screen.getByRole("article", { name: "Steam" });

    expect(card).toHaveTextContent("«Detalles del juego» como Público");
  });

  it("Reembolso", async () => {
    const elden = { copyId: "copy-elden", title: "Elden Ring" };
    const { onMarkLost } = renderTile(steamCard({ missing: [elden] }));

    await userEvent.click(screen.getByRole("button", { name: "Marcar «Ya no lo tengo»" }));

    expect(screen.getByText("Elden Ring ya no aparece en tu cuenta de Steam")).toBeInTheDocument();
    expect(onMarkLost).toHaveBeenCalledWith(elden);
  });

  it("sin la carga inicial pide confirmar la importación", () => {
    renderTile(steamCard({ pendingImport: true }));

    const link = screen.getByRole("link", { name: "Ir a Importar" });

    expect(screen.getByText(/Confirmá la importación para que sumemos tus juegos nuevos/)).toBeInTheDocument();
    expect(link).toHaveAttribute("href", "/import?source=steam");
  });

  it("deshabilita las acciones mientras sincroniza", () => {
    renderTile(steamCard(), { syncing: true, busy: true });

    const sync = screen.getByRole("button", { name: /Sincronizando…/ });

    expect(sync).toBeDisabled();
    expect(screen.getByRole("button", { name: "Desconectar" })).toBeDisabled();
  });

  it("ofrece «Desconectar»", async () => {
    const { onDisconnect } = renderTile(steamCard());

    await userEvent.click(screen.getByRole("button", { name: "Desconectar" }));

    expect(onDisconnect).toHaveBeenCalledTimes(1);
  });

  it("Importación pendiente", () => {
    renderTile(steamCard({ pendingImport: true }));

    const card = screen.getByRole("article", { name: "Steam" });

    expect(card).toHaveTextContent("Confirmá la importación para que sumemos tus juegos nuevos.");
  });

  it("sin importación pendiente no muestra el cartel", () => {
    renderTile(steamCard({ pendingImport: false }));

    const card = screen.getByRole("article", { name: "Steam" });

    expect(card).not.toHaveTextContent("Confirmá la importación");
  });
});
