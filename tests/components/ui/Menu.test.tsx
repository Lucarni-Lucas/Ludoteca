import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { OPTION_PROPS } from "@/components/ui/arrow-focus";
import { Menu } from "@/components/ui/Menu";
import { MenuSearch } from "@/components/ui/MenuSearch";
import { RadioList } from "@/components/ui/RadioList";

import { installPopover } from "./popover-polyfill";

const STORES = ["Steam", "Epic Games", "GOG", "Game Pass", "Microsoft Store", "Switch", "itch.io", "PlayStation", "Ubisoft Conéct"];

function SortMenu({ onChange }: Readonly<{ onChange: (value: string) => void }>) {
  return (
    <Menu label="Ordenar por" button="Orden" buttonClassName="">
      {(close) => (
        <RadioList
          label="Orden"
          options={[
            { value: "recent", label: "Recientes" },
            { value: "score", label: "Puntaje" },
            { value: "title", label: "Título" },
          ]}
          value="score"
          onChange={(value) => {
            onChange(value);
            close();
          }}
        />
      )}
    </Menu>
  );
}

function StoreMenu({ stores }: Readonly<{ stores: readonly string[] }>) {
  return (
    <Menu label="Tiendas" button="Tienda" buttonClassName="">
      {() => (
        <MenuSearch items={stores.map((label) => ({ id: label, label }))} searchLabel="Buscar tienda" emptyText="Nada">
          {({ id, label }) => (
            <button key={id} type="button" {...OPTION_PROPS}>
              {label}
            </button>
          )}
        </MenuSearch>
      )}
    </Menu>
  );
}

describe("Menu", () => {
  beforeEach(installPopover);

  it("dibuja su contenido solo mientras está abierto", async () => {
    render(<SortMenu onChange={vi.fn()} />);
    const button = screen.getByRole("button", { name: "Orden" });

    const before = screen.queryByRole("radiogroup");
    await userEvent.click(button);

    expect(before).not.toBeInTheDocument();
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(within(screen.getByRole("dialog", { name: "Ordenar por" })).getAllByRole("radio")).toHaveLength(3);
  });

  it("al abrirse, el foco va a la opción elegida y las flechas recorren sin elegir", async () => {
    const onChange = vi.fn();
    render(<SortMenu onChange={onChange} />);
    await userEvent.click(screen.getByRole("button", { name: "Orden" }));
    const focusedFirst = document.activeElement;

    await userEvent.keyboard("{ArrowDown}");

    expect(focusedFirst).toHaveTextContent("Puntaje");
    expect(screen.getByRole("radio", { name: "Título" })).toHaveFocus();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("de la última opción, la flecha vuelve a la primera, y al revés", async () => {
    render(<SortMenu onChange={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: "Orden" }));

    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    const afterLast = document.activeElement;
    await userEvent.keyboard("{ArrowUp}");

    expect(afterLast).toHaveTextContent("Recientes");
    expect(screen.getByRole("radio", { name: "Título" })).toHaveFocus();
  });

  it("Enter elige, cierra y devuelve el foco al botón", async () => {
    const onChange = vi.fn();
    render(<SortMenu onChange={onChange} />);
    await userEvent.click(screen.getByRole("button", { name: "Orden" }));

    await userEvent.keyboard("{ArrowDown}{Enter}");

    expect(onChange).toHaveBeenCalledExactlyOnceWith("title");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Orden" })).toHaveFocus();
  });

  it("se cierra al salir con Tab, y Escape vuelve al botón", async () => {
    render(
      <>
        <SortMenu onChange={vi.fn()} />
        <button type="button">Después</button>
      </>,
    );
    const button = screen.getByRole("button", { name: "Orden" });

    await userEvent.click(button);
    await userEvent.tab();
    await userEvent.tab();
    const afterTab = screen.queryByRole("dialog");
    await userEvent.click(button);
    await userEvent.keyboard("{Escape}");

    expect(afterTab).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });

  it("si el botón frena el clic, no se abre", async () => {
    render(
      <Menu label="Ordenar por" button="Orden" buttonClassName="" onButtonClick={(event) => event.preventDefault()}>
        {() => "contenido"}
      </Menu>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Orden" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("avisa cuando se abre y cuando se cierra", async () => {
    const onOpenChange = vi.fn();
    render(
      <Menu label="Ordenar por" button="Orden" buttonClassName="" onOpenChange={onOpenChange}>
        {() => "contenido"}
      </Menu>,
    );
    const button = screen.getByRole("button", { name: "Orden" });

    await userEvent.click(button);
    await userEvent.click(button);

    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });
});

describe("el buscador de un menú", () => {
  beforeEach(installPopover);

  it("con 8 opciones o menos no está", async () => {
    render(<StoreMenu stores={STORES.slice(0, 8)} />);

    await userEvent.click(screen.getByRole("button", { name: "Tienda" }));

    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Steam" })).toHaveFocus();
  });

  it("con más de 8, recibe el foco y no distingue mayúsculas ni tildes", async () => {
    render(<StoreMenu stores={STORES} />);
    await userEvent.click(screen.getByRole("button", { name: "Tienda" }));
    const focused = document.activeElement;

    await userEvent.keyboard("CONECT");

    const options = within(screen.getByRole("dialog", { name: "Tiendas" })).getAllByRole("button");
    expect(focused).toBe(screen.getByRole("textbox", { name: "Buscar tienda" }));
    expect(options.map((option) => option.textContent)).toEqual(["Ubisoft Conéct"]);
  });

  it("si nada coincide, lo dice", async () => {
    render(<StoreMenu stores={STORES} />);
    await userEvent.click(screen.getByRole("button", { name: "Tienda" }));

    await userEvent.keyboard("zzz");

    expect(screen.getByRole("status")).toHaveTextContent("Nada");
  });

  it("la flecha pasa del buscador a la primera opción", async () => {
    render(<StoreMenu stores={STORES} />);
    await userEvent.click(screen.getByRole("button", { name: "Tienda" }));

    await userEvent.keyboard("{ArrowDown}");

    expect(screen.getByRole("button", { name: "Steam" })).toHaveFocus();
  });
});
