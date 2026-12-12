// @vitest-environment jsdom
// La sección es un componente de cliente: corre en jsdom aunque viva en tests/app (proyecto node).
import "../../../../setup-dom";

import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { JournalSection } from "@/app/(app)/games/[id]/journal-section";
import type { JournalEntry } from "@/model/journal/journal-entry";

import { logEntry, statusChange, TODAY } from "../../../../components/journal/journal-fixtures";
import { renderWithIntl } from "../../../../i18n/render-with-intl";

const OK = { ok: true as const, data: undefined };

const actions = vi.hoisted(() => ({
  addJournalEntryAction: vi.fn(),
  updateJournalEntryAction: vi.fn(),
  removeJournalEntryAction: vi.fn(),
}));

vi.mock("@/app/(app)/games/[id]/actions", () => actions);

function renderSection(entries: readonly JournalEntry[]) {
  return renderWithIntl(<JournalSection gameId="disco" entries={entries} today={TODAY} />);
}

describe("JournalSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.values(actions).forEach((action) => action.mockResolvedValue(OK));
  });

  it("Sesión con nota", async () => {
    const older = logEntry({ id: "vieja", occurredOn: "2026-11-01", durationMinutes: 185, note: null });
    const { rerender } = renderSection([older]);
    await userEvent.click(screen.getByRole("button", { name: "Anotar en el diario" }));
    const dialog = within(screen.getByRole("dialog", { name: "Anotar en el diario" }));
    await userEvent.type(dialog.getByRole("spinbutton", { name: "Horas" }), "2");
    await userEvent.type(dialog.getByRole("spinbutton", { name: "Minutos" }), "10");
    await userEvent.type(dialog.getByRole("textbox", { name: "Texto (opcional)" }), "Me cuesta dejar de leer cada diálogo");

    await userEvent.click(dialog.getByRole("button", { name: "Guardar" }));
    // El servidor refresca la ficha con la entrada nueva, ya ordenada.
    const saved = logEntry({ id: "nueva", occurredOn: TODAY, durationMinutes: 130 });
    rerender(<JournalSection gameId="disco" entries={[saved, older]} today={TODAY} />);

    expect(actions.addJournalEntryAction).toHaveBeenCalledWith("disco", {
      occurredOn: TODAY,
      hours: "2",
      minutes: "10",
      note: "Me cuesta dejar de leer cada diálogo",
    });
    expect(screen.getByRole("status")).toHaveTextContent("Anotado en el diario");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const [first] = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(first).toHaveTextContent("Me cuesta dejar de leer cada diálogo");
    expect(screen.getByRole("heading", { name: "Diario · 2 sesiones · 5 h 15 min" })).toBeInTheDocument();
  });

  it("Entrada vacía", async () => {
    renderSection([]);
    await userEvent.click(screen.getByRole("button", { name: "Anotar en el diario" }));

    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Guardar" }));

    expect(screen.getByText("Anotá cuánto jugaste o escribí algo")).toBeInTheDocument();
    expect(actions.addJournalEntryAction).not.toHaveBeenCalled();
  });

  it("un error del servidor queda en la ventana", async () => {
    actions.addJournalEntryAction.mockResolvedValue({
      ok: false,
      error: { code: "JOURNAL_DATE_IN_FUTURE", message: "La fecha no puede ser posterior a hoy" },
    });
    renderSection([]);
    await userEvent.click(screen.getByRole("button", { name: "Anotar en el diario" }));
    const dialog = within(screen.getByRole("dialog"));
    await userEvent.type(dialog.getByRole("textbox", { name: "Texto (opcional)" }), "Nota");

    await userEvent.click(dialog.getByRole("button", { name: "Guardar" }));

    expect(dialog.getByText("La fecha no puede ser posterior a hoy")).toBeInTheDocument();
  });

  it("editar manda la entrada elegida y avisa «Entrada actualizada»", async () => {
    renderSection([logEntry()]);
    await userEvent.click(screen.getByRole("button", { name: "Editar la entrada del 3 nov" }));
    const minutes = within(screen.getByRole("dialog", { name: "Editar la entrada" })).getByRole("spinbutton", { name: "Minutos" });

    await userEvent.clear(minutes);
    await userEvent.type(minutes, "20");
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Guardar" }));

    expect(actions.updateJournalEntryAction).toHaveBeenCalledWith(
      "disco",
      "entrada",
      expect.objectContaining({ occurredOn: "2026-11-03", hours: "2", minutes: "20" }),
    );
    expect(screen.getByRole("status")).toHaveTextContent("Entrada actualizada");
  });

  it("Borrar una entrada", async () => {
    const { rerender } = renderSection([logEntry()]);
    await userEvent.click(screen.getByRole("button", { name: "Borrar la entrada del 3 nov" }));
    expect(actions.removeJournalEntryAction).not.toHaveBeenCalled();

    await userEvent.click(within(screen.getByRole("dialog", { name: "Borrar la entrada" })).getByRole("button", { name: "Borrar" }));
    rerender(<JournalSection gameId="disco" entries={[]} today={TODAY} />);

    expect(actions.removeJournalEntryAction).toHaveBeenCalledWith("disco", "entrada");
    expect(screen.getByRole("status")).toHaveTextContent("Entrada borrada");
    expect(screen.queryByText("Me cuesta dejar de leer cada diálogo")).not.toBeInTheDocument();
  });

  describe("borrar un cambio de estado", () => {
    const wishlist = statusChange({ id: "a-quiero", occurredOn: "2026-11-01", status: { name: "Quiero jugarlo", systemKey: "wishlist" } });
    const abandon = statusChange({
      id: "abandono",
      occurredOn: "2026-11-20",
      status: { name: "Abandonado", systemKey: "abandoned" },
      reasons: [{ name: "Me aburrió", systemKey: "bored" }],
      playedMinutes: 840,
    });

    async function confirmText(entry: JournalEntry, date: string): Promise<string> {
      renderSection([entry]);
      await userEvent.click(screen.getByRole("button", { name: `Borrar el cambio de estado del ${date}` }));
      return within(screen.getByRole("dialog", { name: "Borrar el cambio de estado" })).getByText(/^Se borra/).textContent ?? "";
    }

    it("Borrar un cambio de estado", async () => {
      renderSection([wishlist]);
      await userEvent.click(screen.getByRole("button", { name: "Borrar el cambio de estado del 1 nov" }));
      const dialog = within(screen.getByRole("dialog", { name: "Borrar el cambio de estado" }));

      await userEvent.click(dialog.getByRole("button", { name: "Borrar" }));

      expect(actions.removeJournalEntryAction).toHaveBeenCalledWith("disco", "a-quiero");
      expect(screen.getByRole("status")).toHaveTextContent("Cambio de estado borrado");
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("la confirmación nombra la línea y avisa que el juego sigue en su estado", async () => {
      const entry = wishlist;

      const text = await confirmText(entry, "1 nov");

      expect(text).toBe("Se borra «Pasó a Quiero jugarlo» del 1 nov. El juego sigue en el estado que tiene ahora.");
    });

    it("Borrar un abandono con motivo", async () => {
      const entry = abandon;

      const text = await confirmText(entry, "20 nov");

      expect(text).toBe("Se borra «Pasó a Abandonado» del 20 nov, con sus motivos. El juego sigue en el estado que tiene ahora.");
    });

    it.each([
      { name: "solo una nota", entry: { ...abandon, reasons: [], note: "Muy largo" }, expected: ", con su nota." },
      { name: "motivos y nota", entry: { ...abandon, note: "Muy largo" }, expected: ", con sus motivos y su nota." },
    ])("con $name, la confirmación lo avisa", async ({ entry, expected }) => {
      const change = entry;

      const text = await confirmText(change, "20 nov");

      expect(text).toContain(expected);
    });
  });
});
