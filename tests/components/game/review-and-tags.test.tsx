import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ReviewEditor } from "@/components/game/ReviewEditor";
import { TagEditor } from "@/components/game/TagEditor";

import { renderWithIntl } from "../../i18n/render-with-intl";

function renderReview(review: string | null = null) {
  const onSave = vi.fn();
  renderWithIntl(<ReviewEditor review={review} pending={false} errorMessage={null} onSave={onSave} />);
  return onSave;
}

function renderTags(tags: readonly string[] = [], usedTags: readonly string[] = []) {
  const handlers = { onAdd: vi.fn(), onRemove: vi.fn() };
  renderWithIntl(<TagEditor tags={tags} usedTags={usedTags} pending={false} errorMessage={null} {...handlers} />);
  return handlers;
}

describe("ReviewEditor", () => {
  it("Escribir la reseña", async () => {
    const onSave = renderReview();

    await userEvent.type(screen.getByRole("textbox", { name: "Tu reseña" }), "Una joya del género.");
    await userEvent.click(screen.getByRole("button", { name: "Guardar reseña" }));

    expect(onSave).toHaveBeenCalledWith("Una joya del género.");
  });

  it("muestra la reseña guardada en «Tu reseña»", () => {
    renderReview("Una joya del género.");

    expect(screen.getByRole("textbox", { name: "Tu reseña" })).toHaveValue("Una joya del género.");
  });

  it("«Guardar reseña» está deshabilitado sin cambios, pero sigue en el recorrido con el teclado", async () => {
    const onSave = renderReview("Una joya.");
    const save = screen.getByRole("button", { name: "Guardar reseña" });

    await userEvent.type(screen.getByRole("textbox", { name: "Tu reseña" }), "  ");
    await userEvent.click(save);

    expect(save).toHaveAttribute("aria-disabled", "true");
    expect(save).not.toHaveAttribute("disabled");
    expect(onSave).not.toHaveBeenCalled();
  });

  it("vaciarla se puede guardar", async () => {
    const onSave = renderReview("Una joya.");

    await userEvent.clear(screen.getByRole("textbox", { name: "Tu reseña" }));
    await userEvent.click(screen.getByRole("button", { name: "Guardar reseña" }));

    expect(onSave).toHaveBeenCalledWith("");
  });
});

describe("TagEditor", () => {
  it("Etiqueta nueva", async () => {
    const handlers = renderTags();
    await userEvent.click(screen.getByRole("button", { name: "Etiqueta" }));

    await userEvent.type(screen.getByRole("textbox", { name: "Etiqueta nueva" }), "Para jugar con amigos{Enter}");

    expect(handlers.onAdd).toHaveBeenCalledWith("Para jugar con amigos");
    expect(screen.getByRole("textbox", { name: "Etiqueta nueva" })).toHaveValue("");
  });

  it("tocar «Etiqueta» lleva el foco al campo nuevo", async () => {
    renderTags();

    await userEvent.click(screen.getByRole("button", { name: "Etiqueta" }));

    expect(screen.getByRole("textbox", { name: "Etiqueta nueva" })).toHaveFocus();
  });

  it("muestra las etiquetas del juego", () => {
    renderTags(["Narrativo", "Corto"]);

    const list = within(screen.getByRole("list", { name: "Etiquetas" }));

    expect(list.getByText("Narrativo")).toBeInTheDocument();
    expect(list.getByText("Corto")).toBeInTheDocument();
  });

  it("Sugerencia: tocarla la agrega", async () => {
    const handlers = renderTags([], ["Para jugar con amigos", "Narrativo"]);
    await userEvent.click(screen.getByRole("button", { name: "Etiqueta" }));
    await userEvent.type(screen.getByRole("textbox", { name: "Etiqueta nueva" }), "Para");

    await userEvent.click(within(screen.getByRole("list", { name: "Etiquetas que ya usás" })).getByRole("button", { name: "Para jugar con amigos" }));

    expect(handlers.onAdd).toHaveBeenCalledWith("Para jugar con amigos");
  });

  it("no sugiere las que el juego ya tiene", async () => {
    renderTags(["Narrativo"], ["Narrativo", "Nostálgico"]);
    await userEvent.click(screen.getByRole("button", { name: "Etiqueta" }));

    await userEvent.type(screen.getByRole("textbox", { name: "Etiqueta nueva" }), "n");

    const suggestions = within(screen.getByRole("list", { name: "Etiquetas que ya usás" })).getAllByRole("button");
    expect(suggestions.map((button) => button.textContent)).toEqual(["Nostálgico"]);
  });

  it("quita con «Quitar etiqueta Narrativo»", async () => {
    const handlers = renderTags(["Narrativo"]);

    await userEvent.click(screen.getByRole("button", { name: "Quitar etiqueta Narrativo" }));

    expect(handlers.onRemove).toHaveBeenCalledWith("Narrativo");
  });

  it("«Cancelar» cierra el campo sin agregar", async () => {
    const handlers = renderTags();
    await userEvent.click(screen.getByRole("button", { name: "Etiqueta" }));
    await userEvent.type(screen.getByRole("textbox", { name: "Etiqueta nueva" }), "A medias");

    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(handlers.onAdd).not.toHaveBeenCalled();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });
});
