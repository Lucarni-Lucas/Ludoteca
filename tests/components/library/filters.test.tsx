import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FilterPanel } from "@/components/library/FilterPanel";
import { LibrarySort } from "@/components/library/LibrarySort";
import { MobileFilters } from "@/components/library/MobileFilters";
import { NoResults } from "@/components/library/NoResults";
import { SelectionBar } from "@/components/library/SelectionBar";
import { StatusFilters } from "@/components/library/StatusFilters";
import { TitleFilter } from "@/components/library/TitleFilter";
import { type LibraryFilters, NO_FILTERS } from "@/model/game/filters";
import { NO_STATUS_SELECTION, type StatusSelection } from "@/model/game/status-selection";
import { countLibraryOptions, type LibraryCounts, listStoreOptions } from "@/model/game/summary";
import { groupStatuses } from "@/model/status/status";

import { buildCopy, buildGame, STATUSES, statusByKey } from "../game/game-fixtures";

import { renderWithIntl } from "../../i18n/render-with-intl";
import { installPopover } from "../ui/popover-polyfill";

const GAMES = [
  buildGame({ id: "a", status: statusByKey("wishlist"), copies: [buildCopy({ kind: "free" })] }),
  buildGame({ id: "b", status: statusByKey("abandoned") }),
];
const GROUPS = groupStatuses(STATUSES);
const COUNTS = countLibraryOptions(GAMES, "exclude");
const STORES = listStoreOptions(GAMES);

function PanelHarness({ onChange }: Readonly<{ onChange?: (changes: Partial<LibraryFilters>) => void }>) {
  const [filters, setFilters] = useState(NO_FILTERS);

  return (
    <FilterPanel
      filters={filters}
      counts={COUNTS}
      stores={STORES}
      onChange={(changes) => {
        setFilters((current) => ({ ...current, ...changes }));
        onChange?.(changes);
      }}
    />
  );
}

function StatusHarness({ counts }: Readonly<{ counts: LibraryCounts }>) {
  const [selection, setSelection] = useState(NO_STATUS_SELECTION);
  return <StatusFilters groups={GROUPS} selection={selection} counts={counts} onChange={setSelection} />;
}

function durationSection() {
  return within(screen.getByRole("heading", { name: "¿Cuánto dura?" }).closest("section") as HTMLElement);
}

describe("FilterPanel", () => {
  it("Atajo", async () => {
    const user = userEvent.setup();
    renderWithIntl(<PanelHarness />);

    await user.click(durationSection().getByRole("button", { name: "5–15 h" }));

    expect(durationSection().getByLabelText("Desde (h)")).toHaveValue(5);
    expect(durationSection().getByLabelText("Hasta (h)")).toHaveValue(15);
    expect(durationSection().getByRole("button", { name: "5–15 h" })).toHaveAttribute("aria-pressed", "true");
  });

  it("tocar de nuevo un atajo activo lo saca", async () => {
    const user = userEvent.setup();
    renderWithIntl(<PanelHarness />);
    const shortcut = durationSection().getByRole("button", { name: "5–15 h" });
    await user.click(shortcut);

    await user.click(shortcut);

    expect(durationSection().getByLabelText("Desde (h)")).toHaveValue(null);
  });

  it("muestra la cantidad de juegos de cada tienda y tipo", () => {
    renderWithIntl(<PanelHarness />);

    expect(screen.getByRole("button", { name: "Steam 1" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Gratis 1" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ya no lo tengo 0" })).toBeInTheDocument();
  });

  it("permite elegir varias opciones de un mismo filtro", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWithIntl(<PanelHarness onChange={onChange} />);

    await user.click(screen.getByRole("button", { name: "Gratis 1" }));
    await user.click(screen.getByRole("button", { name: "Comprado 0" }));

    expect(onChange).toHaveBeenLastCalledWith({ kinds: ["free", "purchased"] });
  });

  it("escribe un rango libre con un solo extremo", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWithIntl(<PanelHarness onChange={onChange} />);

    await user.type(durationSection().getByLabelText("Hasta (h)"), "8");

    expect(onChange).toHaveBeenLastCalledWith({ duration: { min: null, max: 8 } });
  });

  it("activa «Mostrar ocultos»", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWithIntl(<PanelHarness onChange={onChange} />);

    await user.click(within(screen.getByRole("radiogroup", { name: "Ocultos" })).getByRole("radio", { name: /^Mostrar ocultos/ }));

    expect(onChange).toHaveBeenCalledWith({ hidden: "include" });
  });
});

describe("StatusFilters", () => {
  it("muestra cada estado con su cantidad", () => {
    const selection: StatusSelection = { statusIds: [], groups: ["not_started"], openGroup: "not_started" };

    renderWithIntl(<StatusFilters groups={GROUPS} selection={selection} counts={COUNTS} onChange={() => undefined} />);

    const row = within(screen.getByRole("group", { name: "Estados de «Sin empezar»" }));
    expect(row.getByRole("button", { name: "Quiero jugarlo 1" })).toBeInTheDocument();
    expect(row.getByRole("button", { name: "Todo «Sin empezar» 1" })).toHaveAttribute("aria-pressed", "true");
    expect(row.queryByRole("button", { name: /^Backlog/ })).not.toBeInTheDocument();
  });

  it("sin nada elegido muestra los grupos con su cantidad, y ningún renglón de estados", () => {
    renderWithIntl(
      <StatusFilters groups={GROUPS} selection={NO_STATUS_SELECTION} counts={COUNTS} onChange={() => undefined} />,
    );

    const groups = within(screen.getByRole("group", { name: "Grupo de estados" }));
    expect(groups.getAllByRole("button").map((button) => button.textContent)).toEqual([
      "Todos 2",
      "En curso 0",
      "Sin empezar 1",
      "Terminado 0",
      "Dejado 1",
    ]);
    expect(groups.getByRole("button", { name: "Todos 2" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("group", { name: /^Estados de/ })).not.toBeInTheDocument();
  });

  it("Grupo entero", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWithIntl(
      <StatusFilters groups={GROUPS} selection={NO_STATUS_SELECTION} counts={COUNTS} onChange={onChange} />,
    );

    await user.click(screen.getByRole("button", { name: "Dejado 1" }));

    expect(onChange).toHaveBeenCalledWith({ statusIds: [], groups: ["dropped"], openGroup: "dropped" });
  });

  it("Varios estados", async () => {
    const user = userEvent.setup();
    const games = [
      buildGame({ id: "a", status: statusByKey("wishlist") }),
      buildGame({ id: "b", status: statusByKey("backlog") }),
    ];
    renderWithIntl(<StatusHarness counts={countLibraryOptions(games, "exclude")} />);
    await user.click(screen.getByRole("button", { name: "Sin empezar 2" }));

    await user.click(screen.getByRole("button", { name: "Quiero jugarlo 1" }));
    await user.click(screen.getByRole("button", { name: "Backlog 1" }));

    expect(screen.getByRole("button", { name: "Quiero jugarlo 1" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Backlog 1" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Todo «Sin empezar» 2" })).toHaveAttribute("aria-pressed", "false");
  });

  it("lo elegido en otro grupo queda después de «También», con su «×»", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const selection: StatusSelection = {
      statusIds: [statusByKey("abandoned").id],
      groups: ["in_progress"],
      openGroup: "not_started",
    };
    renderWithIntl(<StatusFilters groups={GROUPS} selection={selection} counts={COUNTS} onChange={onChange} />);

    await user.click(screen.getByRole("button", { name: "Quitar el filtro Abandonado" }));

    expect(screen.getByText("También")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Quitar el filtro En curso" })).toBeInTheDocument();
    expect(onChange).toHaveBeenCalledWith({ statusIds: [], groups: ["in_progress"], openGroup: "not_started" });
  });

  it("«Todos» saca el filtro", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const selection: StatusSelection = { statusIds: [statusByKey("wishlist").id], groups: [] };
    renderWithIntl(<StatusFilters groups={GROUPS} selection={selection} counts={COUNTS} onChange={onChange} />);

    await user.click(screen.getByRole("button", { name: "Todos 2" }));

    expect(onChange).toHaveBeenCalledWith({ statusIds: [], groups: [] });
  });
});

describe("TitleFilter", () => {
  it("avisa el título que se escribe", async () => {
    const user = userEvent.setup();
    const onTitleChange = vi.fn();
    renderWithIntl(<TitleFilter title="" onTitleChange={onTitleChange} />);

    await user.type(screen.getByRole("textbox", { name: "Filtrar por título" }), "c");

    expect(onTitleChange).toHaveBeenCalledWith("c");
  });

  it("no agrega un segundo searchbox a la página", () => {
    renderWithIntl(<TitleFilter title="" onTitleChange={() => undefined} />);

    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
  });
});

describe("LibrarySort", () => {
  function setWideScreen(wide: boolean): void {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: wide, media: query }));
  }

  beforeEach(installPopover);

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("cambia el orden", async () => {
    setWideScreen(true);
    const user = userEvent.setup();
    const onSortChange = vi.fn();
    renderWithIntl(<LibrarySort sort="recent" onSortChange={onSortChange} />);

    await user.click(screen.getByRole("button", { name: "Ordenar por: Agregados recientemente" }));
    await user.click(screen.getByRole("radio", { name: "Mi puntaje" }));

    expect(onSortChange).toHaveBeenCalledWith("score");
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
  });

  it("en el celu, el mismo botón abre una hoja que se cierra al elegir", async () => {
    setWideScreen(false);
    const user = userEvent.setup();
    const onSortChange = vi.fn();
    renderWithIntl(<LibrarySort sort="recent" onSortChange={onSortChange} />);
    await user.click(screen.getByRole("button", { name: "Ordenar por: Agregados recientemente" }));
    const sheet = screen.getByRole("dialog", { name: "Ordenar por" });

    await user.click(within(sheet).getByRole("radio", { name: "Horas jugadas" }));

    expect(onSortChange).toHaveBeenCalledWith("played");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("NoResults", () => {
  it("Combinación vacía", async () => {
    const user = userEvent.setup();
    const onClear = vi.fn();
    renderWithIntl(<NoResults onClear={onClear} />);

    await user.click(screen.getByRole("button", { name: "Limpiar filtros" }));

    expect(screen.getByText(/No hay juegos con esta combinación de filtros/)).toBeInTheDocument();
    expect(onClear).toHaveBeenCalledOnce();
  });
});

describe("MobileFilters", () => {
  type Overrides = Readonly<{
    onClear?: () => void;
    filters?: LibraryFilters;
    onChange?: (changes: Partial<LibraryFilters>) => void;
  }>;

  function renderFilters(resultCount: number, overrides: Overrides = {}) {
    renderWithIntl(
      <MobileFilters
        open
        onOpenChange={() => undefined}
        groups={GROUPS}
        resultCount={resultCount}
        onClear={overrides.onClear ?? (() => undefined)}
        filters={overrides.filters ?? NO_FILTERS}
        counts={COUNTS}
        stores={STORES}
        onChange={overrides.onChange ?? (() => undefined)}
      />,
    );
  }

  function statusSection() {
    return within(screen.getByRole("heading", { name: "¿En qué estado?" }).closest("section") as HTMLElement);
  }

  it("Pantalla de filtros del celu", () => {
    const resultCount = 5;

    renderFilters(resultCount);

    expect(screen.getByRole("button", { name: "Ver 5 juegos" })).toBeInTheDocument();
  });

  it("dice «Ver 1 juego» en singular", () => {
    const resultCount = 1;

    renderFilters(resultCount);

    expect(screen.getByRole("button", { name: "Ver 1 juego" })).toBeInTheDocument();
  });

  it("«Limpiar» saca los filtros", async () => {
    const user = userEvent.setup();
    const onClear = vi.fn();
    renderFilters(3, { onClear });

    await user.click(screen.getByRole("button", { name: "Limpiar" }));

    expect(onClear).toHaveBeenCalledOnce();
  });

  it("suma estados de varios grupos, sin separarlos por grupo", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const wishlist = statusByKey("wishlist").id;
    renderFilters(2, { filters: { ...NO_FILTERS, statusIds: [wishlist] }, onChange });

    await user.click(statusSection().getByRole("button", { name: "Abandonado" }));

    expect(statusSection().getByRole("button", { name: "Quiero jugarlo" })).toHaveAttribute("aria-pressed", "true");
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ statusIds: [wishlist, statusByKey("abandoned").id], groups: [] }),
    );
  });

  it("un grupo entero que viene de la URL se ve con sus estados elegidos", () => {
    const filters = { ...NO_FILTERS, groups: ["dropped" as const] };

    renderFilters(1, { filters });

    expect(statusSection().getByRole("button", { name: "Abandonado" })).toHaveAttribute("aria-pressed", "true");
    expect(statusSection().getByRole("button", { name: "Quiero jugarlo" })).toHaveAttribute("aria-pressed", "false");
  });

  it("filtra por título desde la misma hoja", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderFilters(1, { onChange });

    await user.type(screen.getByRole("textbox", { name: "Filtrar por título" }), "h");

    expect(onChange).toHaveBeenCalledWith({ title: "h" });
  });
});

describe("SelectionBar", () => {
  it("usa el singular con un solo juego", () => {
    const count = 1;

    renderWithIntl(
      <SelectionBar
        count={count}
        markLabel="Marcar sin interés"
        pending={false}
        errorMessage={null}
        onMark={() => undefined}
        onCancel={() => undefined}
      />,
    );

    expect(screen.getByText("1 seleccionado")).toBeInTheDocument();
  });

  it("no deja marcar si no hay nada elegido", () => {
    const count = 0;

    renderWithIntl(
      <SelectionBar
        count={count}
        markLabel="Marcar sin interés"
        pending={false}
        errorMessage={null}
        onMark={() => undefined}
        onCancel={() => undefined}
      />,
    );

    expect(screen.getByRole("button", { name: "Marcar sin interés" })).toBeDisabled();
  });

  it("marca los elegidos y permite cancelar", async () => {
    const user = userEvent.setup();
    const onMark = vi.fn();
    const onCancel = vi.fn();
    renderWithIntl(
      <SelectionBar
        count={2}
        markLabel="Marcar sin interés"
        pending={false}
        errorMessage={null}
        onMark={onMark}
        onCancel={onCancel}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Marcar sin interés" }));
    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(onMark).toHaveBeenCalledOnce();
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it("tiene solo «Ocultar» y «Cancelar», y el foco empieza en «Cancelar»", () => {
    renderWithIntl(
      <SelectionBar
        count={1}
        markLabel="Ocultar"
        pending={false}
        errorMessage={null}
        onMark={() => undefined}
        onCancel={() => undefined}
      />,
    );

    const buttons = within(screen.getByRole("group", { name: "Selección" })).getAllByRole("button");

    expect(buttons.map((button) => button.textContent)).toEqual(["Ocultar", "Cancelar"]);
    expect(screen.getByRole("button", { name: "Cancelar" })).toHaveFocus();
  });

  it("muestra el error", () => {
    const errorMessage = "No pudimos guardar.";

    renderWithIntl(
      <SelectionBar
        count={1}
        markLabel="Marcar sin interés"
        pending={false}
        errorMessage={errorMessage}
        onMark={() => undefined}
        onCancel={() => undefined}
      />,
    );

    expect(screen.getByText(errorMessage)).toBeInTheDocument();
  });
});

describe("FilterPanel con copias de tipo Otro", () => {
  it("ofrece el tipo «Otro» en «Cómo lo tenés», con su cantidad", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const games = [
      buildGame({ id: "a", copies: [buildCopy({ kind: "other", kindDetail: "Regalo" })] }),
      buildGame({ id: "b", copies: [buildCopy({ kind: "other" })] }),
    ];
    renderWithIntl(
      <FilterPanel filters={NO_FILTERS} counts={countLibraryOptions(games, "exclude")} stores={listStoreOptions(games)} onChange={onChange} />,
    );

    await user.click(screen.getByRole("button", { name: "Otro 2" }));

    expect(onChange).toHaveBeenLastCalledWith({ kinds: ["other"] });
  });
});

describe("FilterPanel: ocultos y marcas", () => {
  it("Solo ocultos", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWithIntl(<PanelHarness onChange={onChange} />);

    const group = screen.getByRole("radiogroup", { name: "Ocultos" });
    await user.click(within(group).getByRole("radio", { name: /^Solo ocultos/ }));

    expect(onChange).toHaveBeenCalledWith({ hidden: "only" });
    expect(within(group).getByRole("radio", { name: /^Solo ocultos/ })).toBeChecked();
    expect(within(group).getByRole("radio", { name: "No mostrar" })).not.toBeChecked();
  });

  it("Solo los sin fin", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWithIntl(<PanelHarness onChange={onChange} />);

    await user.click(screen.getByRole("button", { name: /^Sin fin \d+$/ }));

    expect(onChange).toHaveBeenCalledWith({ marks: ["endless"] });
  });

  it("muestra los filtros en inglés", () => {
    renderWithIntl(<PanelHarness />, { locale: "en" });

    expect(within(screen.getByRole("radiogroup", { name: "Hidden" })).getByRole("radio", { name: /^Only hidden/ })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Marks" })).toBeInTheDocument();
  });
});
