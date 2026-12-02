import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { type StoreHrefs, StoreGroups } from "@/components/store/StoreGroups";

import { buildStoresOverview } from "@/model/store/stores-overview";

import { renderWithIntl } from "../../i18n/render-with-intl";
import { KNOWN, storesView, summary } from "./store-fixtures";

const HREFS: StoreHrefs = { add: "/add", reimport: (source) => `/import?source=${source}`, subscriptions: "/subscriptions" };

function renderGroups(locale: "es" | "en" = "es") {
  const view = storesView();
  renderWithIntl(<StoreGroups overview={view.overview} steamTile={<article aria-label="Steam" />} hrefs={HREFS} />, { locale });
}

describe("StoreGroups", () => {
  it("Usuario con Steam, Epic e itch.io", () => {
    renderGroups();

    const synced = screen.getByRole("region", { name: "Se sincronizan solas" });
    const loaded = screen.getByRole("region", { name: "Importadas o a mano" });
    const notConnected = screen.getByRole("region", { name: "Sin conectar" });
    expect(within(synced).getByRole("article", { name: "Steam" })).toBeInTheDocument();
    expect(within(loaded).getAllByRole("article")).toEqual([
      within(loaded).getByRole("article", { name: "Epic Games" }),
      within(loaded).getByRole("article", { name: "itch.io" }),
    ]);
    expect(within(notConnected).getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "GOG",
      "Microsoft Store",
      "Nintendo Switch",
      "PlayStation",
      "EA app",
      "Ubisoft Connect",
      "Battle.net",
      "Amazon Games",
    ]);
  });

  it("Tarjeta de Epic", () => {
    renderGroups();

    const epic = screen.getByRole("article", { name: "Epic Games" });

    expect(epic).toHaveTextContent("Importación");
    expect(epic).toHaveTextContent("211 juegos");
    expect(epic).toHaveTextContent("importada el 12 nov");
  });

  it("Importar de nuevo", () => {
    renderGroups();

    const link = within(screen.getByRole("article", { name: "Epic Games" })).getByRole("link", { name: /Importar de nuevo/ });

    expect(link).toHaveAttribute("href", "/import?source=playnite");
  });

  it("ofrece «Agregar juego» en una tienda cargada a mano", () => {
    renderGroups();

    const link = within(screen.getByRole("article", { name: "itch.io" })).getByRole("link", { name: /Agregar juego/ });

    expect(link).toHaveAttribute("href", "/add");
    expect(screen.getByRole("article", { name: "itch.io" })).toHaveTextContent("cargado a mano");
  });

  it("Aclaración", () => {
    renderGroups();

    const note = within(screen.getByRole("region", { name: "Sin conectar" })).getByRole("link", {
      name: "Game Pass y las demás suscripciones se manejan en Suscripciones",
    });

    expect(note).toHaveAttribute("href", "/subscriptions");
  });

  it("muestra los grupos y la tarjeta en inglés", () => {
    renderGroups("en");

    const epic = screen.getByRole("article", { name: "Epic Games" });

    expect(screen.getByRole("region", { name: "Imported or added by hand" })).toBeInTheDocument();
    expect(epic).toHaveTextContent("211 games");
    expect(epic).toHaveTextContent("imported on Nov 12");
  });

  it("Tienda con todos sus juegos ocultos", () => {
    const xbox = { id: "own-xbox", name: "Xbox", slug: "xbox" };
    const summaries = [
      { storeId: xbox.id, visibleGames: 0, hasCurrentCopies: true, lastImportedOn: "2026-11-26" },
      summary("Epic Games", { visibleGames: 0, lastImportedOn: "2026-11-26" }),
    ];
    const overview = buildStoresOverview([...KNOWN, xbox], summaries, false);

    renderWithIntl(<StoreGroups overview={overview} steamTile={null} hrefs={HREFS} />);

    expect(screen.queryByRole("article", { name: "Xbox" })).not.toBeInTheDocument();
    expect(screen.queryByText("Xbox")).not.toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Sin conectar" })).getByText("Epic Games")).toBeInTheDocument();
  });
});
