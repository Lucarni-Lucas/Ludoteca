import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { FilterPanel } from "@/components/library/FilterPanel";
import { NO_FILTERS } from "@/model/game/filters";
import { countLibraryOptions, type TagOption } from "@/model/game/summary";

import { renderWithIntl } from "../../i18n/render-with-intl";

const TAGS: readonly TagOption[] = [
  { tag: "Narrativo", count: 2 },
  { tag: "Para jugar con amigos", count: 1 },
];

function renderPanel(tags?: readonly TagOption[], filters = NO_FILTERS) {
  const onChange = vi.fn();
  renderWithIntl(<FilterPanel filters={filters} counts={countLibraryOptions([], "exclude")} stores={[]} tags={tags} onChange={onChange} />);
  return onChange;
}

function tagSection() {
  return screen.getByRole("heading", { name: "Etiquetas" }).closest("section") as HTMLElement;
}

describe("el filtro «Etiquetas»", () => {
  it("Una etiqueta: elegirla la suma al filtro", async () => {
    const onChange = renderPanel(TAGS);

    await userEvent.click(within(tagSection()).getByRole("button", { name: "Para jugar con amigos 1" }));

    expect(onChange).toHaveBeenCalledWith({ tags: ["Para jugar con amigos"] });
  });

  it("muestra cada etiqueta con su cantidad y marca las elegidas", () => {
    renderPanel(TAGS, { ...NO_FILTERS, tags: ["Narrativo"] });

    expect(within(tagSection()).getByRole("button", { name: "Narrativo 2" })).toHaveAttribute("aria-pressed", "true");
    expect(within(tagSection()).getByRole("button", { name: "Para jugar con amigos 1" })).toHaveAttribute("aria-pressed", "false");
  });

  it("Sin etiquetas: el filtro no aparece", () => {
    renderPanel([]);

    expect(screen.queryByRole("heading", { name: "Etiquetas" })).not.toBeInTheDocument();
  });

  it("sacar una elegida la quita del filtro", async () => {
    const onChange = renderPanel(TAGS, { ...NO_FILTERS, tags: ["Narrativo"] });

    await userEvent.click(within(tagSection()).getByRole("button", { name: "Narrativo 2" }));

    expect(onChange).toHaveBeenCalledWith({ tags: [] });
  });
});
