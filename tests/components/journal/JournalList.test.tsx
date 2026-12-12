import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { JournalList } from "@/components/journal/JournalList";
import type { JournalEntry } from "@/model/journal/journal-entry";
import type { Locale } from "@/model/account/locale";

import { renderWithIntl } from "../../i18n/render-with-intl";
import { discoElysiumJournal, logEntry, statusChange, TODAY } from "./journal-fixtures";

function renderList(entries: readonly JournalEntry[], locale: Locale = "es") {
  const handlers = { onAdd: vi.fn(), onEdit: vi.fn(), onRemove: vi.fn() };
  renderWithIntl(<JournalList entries={entries} today={TODAY} {...handlers} />, { locale });
  return handlers;
}

function rows(): string[] {
  return within(screen.getByRole("list"))
    .getAllByRole("listitem")
    .map((item) => item.textContent ?? "");
}

describe("JournalList", () => {
  it("Diario de Disco Elysium", () => {
    renderList(discoElysiumJournal());

    expect(screen.getByRole("heading", { name: "Diario · 9 sesiones · 18 h" })).toBeInTheDocument();
    expect(rows()[0]).toContain("9 nov");
    expect(rows()[8]).toContain("1 nov");
    expect(rows()[9]).toContain("28 oct");
  });

  it("Cambio sin motivo", () => {
    renderList([statusChange()]);

    const [row] = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(within(row).getByText("28 oct")).toBeInTheDocument();
    expect(within(row).getByText("Pasó a Jugando")).toBeInTheDocument();
  });

  it("sin sesiones el encabezado dice solo «Diario»", () => {
    renderList([logEntry({ durationMinutes: null }), statusChange()]);

    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(/^Diario$/);
  });

  it("sin entradas no muestra la lista y ofrece «Anotar en el diario»", async () => {
    const handlers = renderList([]);

    await userEvent.click(screen.getByRole("button", { name: "Anotar en el diario" }));

    expect(screen.queryByRole("list")).not.toBeInTheDocument();
    expect(handlers.onAdd).toHaveBeenCalled();
  });

  it("con una sesión dice «1 sesión», en singular", () => {
    renderList([logEntry({ durationMinutes: 45 })]);

    expect(screen.getByRole("heading", { name: "Diario · 1 sesión · 45 min" })).toBeInTheDocument();
  });

  it("muestra el tiempo con los minutos en dos cifras cuando hay horas", () => {
    renderList([
      logEntry({ id: "a", durationMinutes: 185 }),
      logEntry({ id: "b", durationMinutes: 130 }),
      logEntry({ id: "c", durationMinutes: 45 }),
      logEntry({ id: "d", durationMinutes: 1080 }),
    ]);

    for (const duration of ["3 h 05 min", "2 h 10 min", "45 min", "18 h"]) {
      expect(screen.getByText(duration)).toBeInTheDocument();
    }
  });

  it("una entrada de otro año muestra el año", () => {
    renderList([logEntry({ occurredOn: "2024-03-03", durationMinutes: null, note: "Fecha vieja" })]);

    expect(screen.getByText("3 mar 2024")).toBeInTheDocument();
  });

  it("una nota no tiene duración", () => {
    renderList([logEntry({ durationMinutes: null, note: "Arranqué con un detective que duda de todo" })]);

    const [row] = rows();
    expect(row).toBe("3 novArranqué con un detective que duda de todoEditarBorrar");
  });

  it("un cambio de estado se borra, pero no se edita", async () => {
    const change = statusChange();
    const handlers = renderList([change]);

    await userEvent.click(screen.getByRole("button", { name: "Borrar el cambio de estado del 28 oct" }));

    expect(screen.queryByRole("button", { name: /Editar/ })).not.toBeInTheDocument();
    expect(handlers.onRemove).toHaveBeenCalledWith(change);
  });

  it("lo anotado se edita y se borra con un nombre que dice la fecha", async () => {
    const entry = logEntry();
    const handlers = renderList([entry]);

    await userEvent.click(screen.getByRole("button", { name: "Editar la entrada del 3 nov" }));
    await userEvent.click(screen.getByRole("button", { name: "Borrar la entrada del 3 nov" }));

    expect(handlers.onEdit).toHaveBeenCalledWith(entry);
    expect(handlers.onRemove).toHaveBeenCalledWith(entry);
  });

  it("Abandonado con motivo", () => {
    const change = statusChange({
      status: { name: "Abandonado", systemKey: "abandoned" },
      reasons: [{ name: "Me aburrió", systemKey: "bored" }],
      playedMinutes: 840,
    });

    renderList([change]);

    expect(screen.getByText("Pasó a Abandonado · Me aburrió · con 14 h jugadas")).toBeInTheDocument();
  });

  it("un motivo de fábrica sin renombrar se nombra en el idioma elegido", () => {
    const change = statusChange({
      status: { name: "Abandonado", systemKey: "abandoned" },
      reasons: [{ name: "Me aburrió", systemKey: "bored" }],
    });

    renderList([change], "en");

    expect(screen.getByText("Moved to Abandoned · Got bored")).toBeInTheDocument();
  });

  it("un estado de fábrica sin renombrar se nombra en el idioma elegido", () => {
    renderList([statusChange()], "en");

    expect(screen.getByText("Moved to Playing")).toBeInTheDocument();
  });

  it("un estado renombrado se nombra como lo escribió el usuario", () => {
    renderList([statusChange({ status: { name: "Dándole", systemKey: "playing" } })], "en");

    expect(screen.getByText("Moved to Dándole")).toBeInTheDocument();
  });
});
