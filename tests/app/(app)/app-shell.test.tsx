// @vitest-environment jsdom
// El marco es un componente de cliente: corre en jsdom aunque viva en tests/app (proyecto node).
import "../../setup-dom";

import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AppShell } from "@/app/(app)/app-shell";

import { renderWithIntl } from "../../i18n/render-with-intl";

const pathname = vi.hoisted(() => ({ current: "/library" }));

vi.mock("next/navigation", () => ({ usePathname: () => pathname.current }));

let online = true;

function goOffline() {
  online = false;
  act(() => {
    window.dispatchEvent(new Event("offline"));
  });
}

function goOnline() {
  online = true;
  act(() => {
    window.dispatchEvent(new Event("online"));
  });
}

function renderShell() {
  renderWithIntl(
    <AppShell avatarInitial="L">
      <input aria-label="Buscar juego" />
    </AppShell>,
  );
}

beforeEach(() => {
  online = true;
  pathname.current = "/library";
  vi.spyOn(navigator, "onLine", "get").mockImplementation(() => online);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("AppShell sin conexión", () => {
  it("con conexión no hay aviso", () => {
    renderShell();

    expect(screen.queryByText(/Para guardar cambios necesitás conexión/)).not.toBeInTheDocument();
  });

  it("sin conexión y sin copia muestra el aviso corto arriba", () => {
    renderShell();

    goOffline();

    expect(screen.getByText("Sin conexión. Para guardar cambios necesitás conexión.")).toBeInTheDocument();
  });

  it("en la biblioteca no hay panel: la pantalla sigue andando", () => {
    renderShell();

    goOffline();

    expect(screen.queryByText(/Esta pantalla necesita conexión/)).not.toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Buscar juego" })).toBeVisible();
  });

  it("en Agregar sin conexión se ve el panel y lo escrito en el buscador sigue al volver la conexión", async () => {
    pathname.current = "/add";
    renderShell();
    await userEvent.type(screen.getByRole("textbox", { name: "Buscar juego" }), "Hades");

    goOffline();
    const panelShown = screen.queryByText("Esta pantalla necesita conexión. Cuando vuelva, se actualiza sola.") !== null;
    const fieldShown = screen.queryByRole("textbox", { name: "Buscar juego" }) !== null;
    goOnline();

    expect(panelShown).toBe(true);
    expect(fieldShown).toBe(false);
    expect(screen.queryByText(/Esta pantalla necesita conexión/)).not.toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Buscar juego" })).toHaveValue("Hades");
  });
});
