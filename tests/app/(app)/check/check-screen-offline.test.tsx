// @vitest-environment jsdom
// La pantalla es un componente de cliente: corre en jsdom aunque viva en tests/app (proyecto node).
import "../../../setup-dom";

import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";

import { CheckScreen } from "@/app/(app)/check/check-screen";
import { ConnectivityProvider } from "@/hooks/use-connectivity";
import type { ConnectivityMode } from "@/model/device/offline-screen";

import { buildCopy, buildGame } from "../../../components/game/game-fixtures";
import { renderWithIntl } from "../../../i18n/render-with-intl";

const CIVILIZATION = buildGame({ id: "civ", title: "Civilization VI", copies: [buildCopy()] });
const GTA = buildGame({
  id: "gta",
  title: "Grand Theft Auto V",
  alternativeNames: ["GTA 5", "GTA V"],
  copies: [buildCopy()],
});

const OFFLINE_NO_MATCH = "No está en tu biblioteca. Sin conexión no pudimos buscarlo por otros nombres.";

function renderScreen(mode: ConnectivityMode) {
  return renderWithIntl(
    <ConnectivityProvider savedAt={null} mode={mode}>
      <CheckScreen games={[CIVILIZATION, GTA]} initialQuery="" avatarInitial="L" today="2026-12-09" />
    </ConnectivityProvider>,
  );
}

async function search(text: string) {
  await userEvent.type(screen.getByRole("searchbox", { name: "Nombre del juego" }), text);
}

describe("CheckScreen sin conexión", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/check");
    window.localStorage.clear();
  });

  it("Sin resultados sin señal", async () => {
    renderScreen("offline");

    await search("Celeste");

    expect(screen.getByText(OFFLINE_NO_MATCH)).toBeInTheDocument();
    expect(screen.queryByText("No lo tenés")).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Agregar a tu biblioteca" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Ya lo tengo en otro lado" })).not.toBeInTheDocument();
  });

  it("Otro nombre sin señal", async () => {
    renderScreen("offline");

    await search("GTA 5");

    expect(screen.getByRole("heading", { name: "Grand Theft Auto V" })).toBeInTheDocument();
  });

  it("si la página fue lenta tampoco da el veredicto de que no lo tiene", async () => {
    renderScreen("slow");

    await search("Celeste");

    expect(screen.getByText(OFFLINE_NO_MATCH)).toBeInTheDocument();
    expect(screen.queryByText("No lo tenés")).not.toBeInTheDocument();
  });

  it("con conexión sigue igual que siempre", async () => {
    renderScreen("online");

    await search("Celeste");

    expect(screen.getByText("No lo tenés")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Agregar a tu biblioteca" })).toBeInTheDocument();
    expect(screen.queryByText(OFFLINE_NO_MATCH)).not.toBeInTheDocument();
  });
});
