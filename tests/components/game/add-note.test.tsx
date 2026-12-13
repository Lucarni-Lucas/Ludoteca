import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { IgdbAddDialog } from "@/components/game/IgdbAddDialog";
import { ManualGameForm } from "@/components/game/ManualGameForm";
import { groupStatuses } from "@/model/status/status";

import { STATUSES } from "./game-fixtures";

import { renderWithIntl } from "../../i18n/render-with-intl";

beforeAll(() => {
  // La barra del puntaje usa Radix Slider, que lo necesita, y jsdom no lo implementa.
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    },
  );
});

// Tipear la nota letra por letra con userEvent puede pasar los 5 s por defecto con la máquina cargada.
const TYPING_TIMEOUT_MS = 15_000;

const GROUPS = groupStatuses(STATUSES);
const STORES = [{ id: "itch", name: "itch.io", slug: "itch-io" }];

function renderIgdbDialog() {
  const onSave = vi.fn();
  renderWithIntl(
    <IgdbAddDialog
      open
      onOpenChange={() => undefined}
      title="Outer Wilds"
      stores={STORES}
      statusGroups={GROUPS}
      pending={false}
      errorMessage={null}
      onSave={onSave}
    />,
  );
  return onSave;
}

function renderManualForm() {
  const onSubmit = vi.fn();
  renderWithIntl(
    <ManualGameForm
      initialTitle="Cartas del Faro"
      stores={STORES}
      statusGroups={GROUPS}
      pending={false}
      errorMessage={null}
      uploading={false}
      uploadError={null}
      onUploadCover={vi.fn(async () => undefined)}
      onSubmit={onSubmit}
    />,
  );
  return onSubmit;
}

describe("nota al agregar", () => {
  it("Agregar con nota, desde IGDB", async () => {
    const onSave = renderIgdbDialog();

    await userEvent.type(screen.getByRole("textbox", { name: "Nota (opcional)" }), "Me lo recomendó Martín");
    await userEvent.click(screen.getByRole("button", { name: "Guardar juego" }));

    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ note: "Me lo recomendó Martín" }));
  }, TYPING_TIMEOUT_MS);

  it("Agregar sin nota, desde IGDB, no manda el campo", async () => {
    const onSave = renderIgdbDialog();

    await userEvent.click(screen.getByRole("button", { name: "Guardar juego" }));

    expect(onSave.mock.calls[0][0]).not.toHaveProperty("note");
  });

  it("una nota con solo espacios no viaja", async () => {
    const onSave = renderIgdbDialog();

    await userEvent.type(screen.getByRole("textbox", { name: "Nota (opcional)" }), "   ");
    await userEvent.click(screen.getByRole("button", { name: "Guardar juego" }));

    expect(onSave.mock.calls[0][0]).not.toHaveProperty("note");
  });

  it("Agregar con nota, a mano", async () => {
    const onSubmit = renderManualForm();

    await userEvent.type(screen.getByRole("textbox", { name: "Nota (opcional)" }), "Me lo recomendó Martín");
    await userEvent.click(screen.getByRole("button", { name: "Guardar juego" }));

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ title: "Cartas del Faro", note: "Me lo recomendó Martín" }));
  });

  it("Agregar sin nota, a mano, no manda el campo", async () => {
    const onSubmit = renderManualForm();

    await userEvent.click(screen.getByRole("button", { name: "Guardar juego" }));

    expect(onSubmit.mock.calls[0][0]).not.toHaveProperty("note");
  });
});
