import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Chip, RemovableChip } from "@/components/ui/Chip";
import { RadioList } from "@/components/ui/RadioList";
import { SegmentedControl } from "@/components/ui/SegmentedControl";

const GROUPS = [
  { value: "all", label: "Todos", count: 16 },
  { value: "in_progress", label: "En curso", count: 4 },
] as const;

const HIDDEN = [
  { value: "exclude", label: "No mostrar" },
  { value: "only", label: "Solo ocultos", count: 2 },
] as const;

describe("Chip", () => {
  it("dice su texto con la cantidad y si está elegido", async () => {
    const onClick = vi.fn();
    render(<Chip label="Steam" count={7} pressed onClick={onClick} />);

    await userEvent.click(screen.getByRole("button", { name: "Steam 7", pressed: true }));

    expect(onClick).toHaveBeenCalledOnce();
  });

  it("uno que se saca dice qué filtro quita", async () => {
    const onRemove = vi.fn();
    render(<RemovableChip label="Lo probé" removeLabel="Quitar el filtro Lo probé" onRemove={onRemove} />);

    await userEvent.click(screen.getByRole("button", { name: "Quitar el filtro Lo probé" }));

    expect(onRemove).toHaveBeenCalledOnce();
  });
});

describe("SegmentedControl", () => {
  it("siempre tiene una sola elegida, y tocar otra la cambia", async () => {
    const onChange = vi.fn();
    render(<SegmentedControl label="Grupo de estados" options={GROUPS} value="all" onChange={onChange} />);

    await userEvent.click(screen.getByRole("button", { name: "En curso 4" }));

    expect(screen.getAllByRole("button", { pressed: true })).toEqual([screen.getByRole("button", { name: "Todos 16" })]);
    expect(onChange).toHaveBeenCalledExactlyOnceWith("in_progress");
  });
});

describe("RadioList", () => {
  it("marca la elegida y cambia al tocar otra", async () => {
    const onChange = vi.fn();
    render(<RadioList label="Ocultos" options={HIDDEN} value="exclude" onChange={onChange} />);

    await userEvent.click(screen.getByRole("radio", { name: "Solo ocultos 2" }));

    expect(screen.getByRole("radio", { name: "No mostrar" })).toBeChecked();
    expect(onChange).toHaveBeenCalledExactlyOnceWith("only");
  });

  it("las flechas recorren las opciones sin elegir y paran en los extremos", async () => {
    const onChange = vi.fn();
    render(<RadioList label="Ocultos" options={HIDDEN} value="exclude" onChange={onChange} />);
    screen.getByRole("radio", { name: "No mostrar" }).focus();

    await userEvent.keyboard("{ArrowUp}{ArrowDown}{ArrowDown}");

    expect(screen.getByRole("radio", { name: "Solo ocultos 2" })).toHaveFocus();
    expect(onChange).not.toHaveBeenCalled();
  });
});
