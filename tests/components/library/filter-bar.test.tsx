import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { FilterBar } from "@/components/library/FilterBar";
import { type LibraryFilters, NO_FILTERS, type NumberRange } from "@/model/game/filters";
import { countLibraryOptions, listStoreOptions, listTagOptions } from "@/model/game/summary";

import { renderWithIntl } from "../../i18n/render-with-intl";
import { buildCopy, buildGame } from "../game/game-fixtures";
import { installPopover } from "../ui/popover-polyfill";

const GAMES = [
  buildGame({ id: "a", title: "Hades", copies: [buildCopy({ id: "1", storeId: "steam", storeName: "Steam" })] }),
  buildGame({ id: "b", title: "Celeste", copies: [buildCopy({ id: "2", storeId: "gog", storeName: "GOG" })] }),
  buildGame({ id: "c", title: "Control", copies: [buildCopy({ id: "3", storeId: "epic", storeName: "Epic Games" })] }),
];
const COUNTS = countLibraryOptions(GAMES, "exclude");
const STORES = listStoreOptions(GAMES);

type HarnessProps = Readonly<{ initial?: Partial<LibraryFilters>; onClear?: () => void }>;

function Harness({ initial, onClear }: HarnessProps) {
  const [filters, setFilters] = useState<LibraryFilters>({ ...NO_FILTERS, ...initial });

  return (
    <FilterBar
      filters={filters}
      counts={COUNTS}
      stores={STORES}
      tags={listTagOptions(GAMES, "exclude")}
      onChange={(changes) => setFilters((current) => ({ ...current, ...changes }))}
      onClear={onClear}
    />
  );
}

function range(min: number | null, max: number | null): NumberRange {
  return { min, max };
}

describe("FilterBar", () => {
  beforeEach(installPopover);

  it("Una tienda", async () => {
    const user = userEvent.setup();
    renderWithIntl(<Harness />);
    await user.click(screen.getByRole("button", { name: "Tienda" }));

    await user.click(screen.getByRole("checkbox", { name: "Steam 1" }));

    expect(screen.getByRole("button", { name: "Tienda: Steam" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Steam 1" })).toBeChecked();
  });

  it("Tres tiendas", async () => {
    const user = userEvent.setup();
    renderWithIntl(<Harness />);
    await user.click(screen.getByRole("button", { name: "Tienda" }));

    await user.click(screen.getByRole("checkbox", { name: "Steam 1" }));
    await user.click(screen.getByRole("checkbox", { name: "GOG 1" }));
    await user.click(screen.getByRole("checkbox", { name: "Epic Games 1" }));

    expect(screen.getByRole("button", { name: "Tienda · 3" })).toBeInTheDocument();
  });

  it("Un filtro en la PC", async () => {
    const user = userEvent.setup();
    renderWithIntl(<Harness />);
    await user.click(screen.getByRole("button", { name: "Duración" }));

    await user.click(screen.getByRole("button", { name: "5–15 h" }));

    expect(screen.getByLabelText("Desde (h)")).toHaveValue(5);
    expect(screen.getByLabelText("Hasta (h)")).toHaveValue(15);
    expect(screen.getByRole("button", { name: "Duración: 5–15 h" })).toBeInTheDocument();
  });

  it.each([
    ["es", { duration: range(40, null) }, "Duración: 40 h o más"],
    ["es", { duration: range(0, 5) }, "Duración: hasta 5 h"],
    ["es", { duration: range(null, 5) }, "Duración: hasta 5 h"],
    ["es", { played: range(12.5, 12.5) }, "Horas jugadas: 12.5 h"],
    ["es", { score: range(8, null) }, "Puntaje: 8 o más"],
    ["es", { score: range(7.5, 9) }, "Puntaje: 7.5–9"],
    ["es", { score: range(null, 6) }, "Puntaje: hasta 6"],
    ["en", { duration: range(5, 15) }, "Length: 5–15 h"],
    ["en", { duration: range(40, null) }, "Length: 40 h or more"],
    ["en", { played: range(null, 5) }, "Hours played: up to 5 h"],
    ["en", { score: range(8, 8) }, "Score: 8"],
  ] as const)("un rango dice sus números: %s, %o → «%s»", (locale, initial, name) => {
    renderWithIntl(<Harness initial={initial} />, { locale });

    expect(screen.getByRole("button", { name })).toBeInTheDocument();
  });

  it("las marcas y los ocultos se cuentan juntos en «Más filtros»", async () => {
    const user = userEvent.setup();
    renderWithIntl(<Harness />);
    await user.click(screen.getByRole("button", { name: "Más filtros" }));

    await user.click(screen.getByRole("checkbox", { name: /^Sin fin/ }));
    await user.click(screen.getByRole("radio", { name: /^Mostrar ocultos/ }));

    expect(screen.getByRole("button", { name: "Más filtros · 2" })).toBeInTheDocument();
  });

  it("sin etiquetas en los juegos, no ofrece ese filtro", () => {
    renderWithIntl(<Harness />);

    expect(screen.queryByRole("button", { name: "Etiquetas" })).not.toBeInTheDocument();
  });

  it("«Limpiar filtros» aparece solo si hay algo para limpiar", async () => {
    const user = userEvent.setup();
    const onClear = vi.fn();
    const { rerender } = renderWithIntl(<Harness onClear={onClear} />);
    await user.click(screen.getByRole("button", { name: "Limpiar filtros" }));

    rerender(<Harness />);

    expect(onClear).toHaveBeenCalledOnce();
    expect(screen.queryByRole("button", { name: "Limpiar filtros" })).not.toBeInTheDocument();
  });
});
