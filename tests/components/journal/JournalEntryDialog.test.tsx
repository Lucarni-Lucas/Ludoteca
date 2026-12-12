import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { JournalEntryDialog } from "@/components/journal/JournalEntryDialog";
import type { LogEntry } from "@/model/journal/journal-entry";

import { renderWithIntl } from "../../i18n/render-with-intl";
import { logEntry, TODAY } from "./journal-fixtures";

function renderDialog(entry: LogEntry | null = null, errorMessage: string | null = null) {
  const onSave = vi.fn();
  renderWithIntl(
    <JournalEntryDialog
      open
      onOpenChange={() => undefined}
      entry={entry}
      today={TODAY}
      pending={false}
      errorMessage={errorMessage}
      onSave={onSave}
    />,
  );
  return onSave;
}

describe("JournalEntryDialog", () => {
  it("arranca con la fecha de hoy y sin tiempo ni texto", () => {
    renderDialog();

    expect(screen.getByLabelText("Fecha")).toHaveValue(TODAY);
    expect(screen.getByRole("spinbutton", { name: "Horas" })).toHaveValue(null);
    expect(screen.getByRole("spinbutton", { name: "Minutos" })).toHaveValue(null);
    expect(screen.getByRole("textbox", { name: "Texto (opcional)" })).toHaveValue("");
  });

  it("Sesión con nota", async () => {
    const onSave = renderDialog();

    await userEvent.type(screen.getByRole("spinbutton", { name: "Horas" }), "2");
    await userEvent.type(screen.getByRole("spinbutton", { name: "Minutos" }), "10");
    await userEvent.type(screen.getByRole("textbox", { name: "Texto (opcional)" }), "Me cuesta dejar de leer cada diálogo");
    await userEvent.click(screen.getByRole("button", { name: "Guardar" }));

    expect(onSave).toHaveBeenCalledWith({
      occurredOn: TODAY,
      hours: "2",
      minutes: "10",
      note: "Me cuesta dejar de leer cada diálogo",
    });
  });

  it("Entrada vacía", async () => {
    const onSave = renderDialog();

    await userEvent.click(screen.getByRole("button", { name: "Guardar" }));

    expect(screen.getByText("Anotá cuánto jugaste o escribí algo")).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });

  it("con 0 h 0 min y solo espacios también avisa", async () => {
    const onSave = renderDialog();
    await userEvent.type(screen.getByRole("spinbutton", { name: "Horas" }), "0");
    await userEvent.type(screen.getByRole("textbox", { name: "Texto (opcional)" }), "   ");

    await userEvent.click(screen.getByRole("button", { name: "Guardar" }));

    expect(screen.getByText("Anotá cuánto jugaste o escribí algo")).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });

  it("el aviso se va al escribir", async () => {
    renderDialog();
    await userEvent.click(screen.getByRole("button", { name: "Guardar" }));

    await userEvent.type(screen.getByRole("textbox", { name: "Texto (opcional)" }), "A");

    expect(screen.queryByText("Anotá cuánto jugaste o escribí algo")).not.toBeInTheDocument();
  });

  it("al editar arranca con lo anotado", () => {
    renderDialog(logEntry({ occurredOn: "2026-11-01", durationMinutes: 185, note: "Mucho texto" }));

    expect(screen.getByRole("dialog", { name: "Editar la entrada" })).toBeInTheDocument();
    expect(screen.getByLabelText("Fecha")).toHaveValue("2026-11-01");
    expect(screen.getByRole("spinbutton", { name: "Horas" })).toHaveValue(3);
    expect(screen.getByRole("spinbutton", { name: "Minutos" })).toHaveValue(5);
    expect(screen.getByRole("textbox", { name: "Texto (opcional)" })).toHaveValue("Mucho texto");
  });

  it("muestra el error del servidor", () => {
    renderDialog(null, "La fecha no puede ser posterior a hoy");

    expect(screen.getByText("La fecha no puede ser posterior a hoy")).toBeInTheDocument();
  });

  it("no deja elegir una fecha posterior a hoy", () => {
    renderDialog();

    expect(screen.getByLabelText("Fecha")).toHaveAttribute("max", TODAY);
  });
});
