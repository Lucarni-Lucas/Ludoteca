import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { StatusSettings } from "@/components/status/StatusSettings";
import { DEFAULT_STATUSES, groupStatuses, type Status } from "@/model/status/status";
import type { Locale } from "@/model/account/locale";

import { renderWithIntl } from "../../i18n/render-with-intl";

const STATUSES: readonly Status[] = DEFAULT_STATUSES.map((value) => ({ ...value, id: value.systemKey ?? "" }));
const REPLAYING: Status = { id: "rejugando", group: "in_progress", name: "Rejugando", color: "lime", position: 3, systemKey: null };

function renderSettings(statuses: readonly Status[] = [...STATUSES, REPLAYING], locale: Locale = "es") {
  const handlers = { onRename: vi.fn(), onMove: vi.fn(), onToggleActive: vi.fn(), onRemove: vi.fn(), onRestore: vi.fn(), onAdd: vi.fn() };
  renderWithIntl(<StatusSettings groups={groupStatuses(statuses)} {...handlers} />, { locale });
  return handlers;
}

function group(name: string) {
  return within(screen.getByRole("region", { name }));
}

describe("StatusSettings", () => {
  it("Estado «Rejugando»: aparece al final de En curso con «TUYO»", () => {
    renderSettings();

    const names = group("En curso")
      .getAllByRole("textbox")
      .map((input) => (input as HTMLInputElement).value);
    expect(names).toEqual(["Jugando", "En pausa", "Rejugando"]);
    expect(group("En curso").getAllByText("TUYO")).toHaveLength(1);
  });

  it("muestra los cuatro grupos con su pista", () => {
    renderSettings();

    expect(screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent)).toEqual([
      "En curso",
      "Sin empezar",
      "Terminado",
      "Dejado",
    ]);
    expect(screen.getByText("Abandonado pide motivo")).toBeInTheDocument();
  });

  it("renombra con Enter", async () => {
    const handlers = renderSettings();
    const input = screen.getByRole("textbox", { name: "Nombre de Quiero jugarlo" });

    await userEvent.clear(input);
    await userEvent.type(input, "Lo próximo{Enter}");

    expect(handlers.onRename).toHaveBeenCalledWith(expect.objectContaining({ id: "wishlist" }), "Lo próximo");
  });

  it("renombra al salir del campo", async () => {
    const handlers = renderSettings();
    const input = screen.getByRole("textbox", { name: "Nombre de Rejugando" });

    await userEvent.type(input, " otra vez");
    await userEvent.tab();

    expect(handlers.onRename).toHaveBeenCalledWith(REPLAYING, "Rejugando otra vez");
  });

  it("vacío o igual que antes no cambia nada y vuelve al nombre", async () => {
    const handlers = renderSettings();
    const input = screen.getByRole("textbox", { name: "Nombre de Rejugando" });

    await userEvent.clear(input);
    await userEvent.tab();
    await userEvent.click(input);
    await userEvent.tab();

    expect(handlers.onRename).not.toHaveBeenCalled();
    expect(input).toHaveValue("Rejugando");
  });

  it("«Subir» y «Bajar» llevan el nombre del estado", async () => {
    const handlers = renderSettings();

    await userEvent.click(screen.getByRole("button", { name: "Subir Rejugando" }));
    await userEvent.click(screen.getByRole("button", { name: "Bajar Jugando" }));

    expect(handlers.onMove).toHaveBeenNthCalledWith(1, REPLAYING, "up");
    expect(handlers.onMove).toHaveBeenNthCalledWith(2, expect.objectContaining({ id: "playing" }), "down");
  });

  it("no deja subir el primero ni bajar el último", () => {
    renderSettings();

    expect(screen.getByRole("button", { name: "Subir Jugando" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Bajar Rejugando" })).toBeDisabled();
  });

  it("«Desactivar» dice si está desactivado y tacha el nombre", async () => {
    const tried = STATUSES.find(({ systemKey }) => systemKey === "tried") as Status;
    const handlers = renderSettings(STATUSES.map((status) => (status.id === tried.id ? { ...status, active: false } : status)));

    await userEvent.click(screen.getByRole("button", { name: "Desactivar Abandonado" }));

    expect(screen.getByRole("button", { name: "Desactivar Lo probé" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Desactivar Abandonado" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("textbox", { name: "Nombre de Lo probé" }).closest("li")).toHaveAttribute("data-active", "false");
    expect(handlers.onToggleActive).toHaveBeenCalledWith(expect.objectContaining({ id: "abandoned" }));
  });

  it("«Borrar» está solo en los propios", async () => {
    const handlers = renderSettings();

    await userEvent.click(screen.getByRole("button", { name: "Borrar Rejugando" }));

    expect(screen.getAllByRole("button", { name: /^Borrar / })).toHaveLength(1);
    expect(handlers.onRemove).toHaveBeenCalledWith(REPLAYING);
  });

  it("ofrece un estado nuevo en cada grupo", async () => {
    const handlers = renderSettings();

    await userEvent.click(screen.getByRole("button", { name: "Nuevo estado en «Dejado»" }));

    expect(handlers.onAdd).toHaveBeenCalledWith("dropped");
  });

  it("un estado de fábrica sin renombrar se ve en el idioma elegido", () => {
    renderSettings(STATUSES, "en");

    expect(screen.getByRole("textbox", { name: "Name of Playing" })).toHaveValue("Playing");
  });

  describe("restaurar el nombre", () => {
    const renamed = STATUSES.map((status) => (status.systemKey === "abandoned" ? { ...status, name: "Lo dejé" } : status));

    it("Restaurar «Abandonado»: el renombrado ofrece «Restaurar nombre» en el lugar de la «×»", async () => {
      const handlers = renderSettings(renamed);
      const row = screen.getByRole("textbox", { name: "Nombre de Lo dejé" }).closest("li") as HTMLElement;

      await userEvent.click(within(row).getByRole("button", { name: "Restaurar nombre de Lo dejé" }));

      expect(handlers.onRestore).toHaveBeenCalledWith(expect.objectContaining({ id: "abandoned" }));
      expect(row.lastElementChild).toHaveAccessibleName("Restaurar nombre de Lo dejé");
      expect(within(row).queryByRole("button", { name: /^Borrar/ })).not.toBeInTheDocument();
    });

    it("Restaurar «Abandonado»: con el nombre de fábrica se ve en el idioma elegido", () => {
      const restored = STATUSES;

      renderSettings(restored, "en");

      expect(screen.getByRole("textbox", { name: "Name of Abandoned" })).toHaveValue("Abandoned");
      expect(screen.queryByRole("button", { name: /^Restore the name/ })).not.toBeInTheDocument();
    });

    it("Sin renombrar", () => {
      const statuses = renamed;

      renderSettings(statuses);

      expect(screen.queryByRole("button", { name: "Restaurar nombre de Jugando" })).not.toBeInTheDocument();
      expect(screen.getAllByRole("button", { name: /^Restaurar nombre/ })).toHaveLength(1);
    });

    it("un estado propio no ofrece «Restaurar nombre»", () => {
      const statuses = [...STATUSES, REPLAYING];

      renderSettings(statuses);

      expect(screen.queryByRole("button", { name: /^Restaurar nombre/ })).not.toBeInTheDocument();
    });
  });
});
