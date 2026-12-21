import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Modal } from "@/components/ui/Modal";

import { renderWithIntl } from "../../i18n/render-with-intl";

function renderSheet() {
  const onOpenChange = vi.fn();
  const view = renderWithIntl(
    <Modal open onOpenChange={onOpenChange} title="Ordenar por" sheet="content">
      <button type="button">Mi puntaje</button>
    </Modal>,
  );

  return { onOpenChange, ...view };
}

function handle(): HTMLElement {
  return screen.getByRole("dialog").querySelector<HTMLElement>("[data-sheet-handle]") as HTMLElement;
}

function drag(distance: number): void {
  fireEvent.pointerDown(handle(), { pointerId: 1, clientY: 100 });
  fireEvent.pointerMove(window, { pointerId: 1, clientY: 100 + distance });
}

describe("la manija de una hoja", () => {
  it("arrastrarla para abajo la cierra", () => {
    const { onOpenChange } = renderSheet();

    drag(120);
    fireEvent.pointerUp(window, { pointerId: 1, clientY: 220 });

    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
  });

  it("mientras se arrastra, la hoja sigue al dedo", () => {
    renderSheet();

    drag(30);

    expect(screen.getByRole("dialog").style.getPropertyValue("--sheet-offset")).toBe("30px");
  });

  it("un arrastre corto la devuelve a su lugar", () => {
    const { onOpenChange } = renderSheet();

    drag(30);
    fireEvent.pointerUp(window, { pointerId: 1, clientY: 130 });

    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog").style.getPropertyValue("--sheet-offset")).toBe("");
  });

  it("si el celu corta el gesto, no se cierra", () => {
    const { onOpenChange } = renderSheet();

    drag(120);
    fireEvent.pointerCancel(window, { pointerId: 1, clientY: 220 });

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("otro dedo en la pantalla no la mueve ni la cierra", () => {
    const { onOpenChange } = renderSheet();

    drag(10);
    fireEvent.pointerMove(window, { pointerId: 2, clientY: 400 });
    fireEvent.pointerUp(window, { pointerId: 2, clientY: 400 });

    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog").style.getPropertyValue("--sheet-offset")).toBe("10px");
  });

  it("no la lee el lector de pantalla ni recibe el foco", () => {
    renderSheet();

    const found = handle();

    expect(found).toHaveAttribute("aria-hidden", "true");
    expect(found).not.toHaveAttribute("tabindex");
  });

  it("las ventanas que no son una hoja no la tienen", () => {
    renderWithIntl(
      <Modal open onOpenChange={vi.fn()} title="Quitar juego">
        Contenido
      </Modal>,
    );

    const dialog = screen.getByRole("dialog");

    expect(dialog.querySelector("[data-sheet-handle]")).toBeNull();
  });
});

describe("el botón de volver con una hoja abierta", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function stubCloseWatcher() {
    const watchers: EventTarget[] = [];
    const destroy = vi.fn();

    vi.stubGlobal(
      "CloseWatcher",
      class extends EventTarget {
        destroy = destroy;

        constructor() {
          super();
          watchers.push(this);
        }
      },
    );

    return { watchers, destroy };
  }

  it("cierra la hoja y no sale de la pantalla", () => {
    const { watchers } = stubCloseWatcher();
    const { onOpenChange } = renderSheet();

    act(() => {
      watchers.at(-1)?.dispatchEvent(new Event("close"));
    });

    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
  });

  it("con la hoja cerrada, deja de esperarlo", () => {
    const { destroy } = stubCloseWatcher();
    const { unmount } = renderSheet();

    unmount();

    expect(destroy).toHaveBeenCalled();
  });

  it("si el navegador no lo ofrece, la hoja funciona igual", () => {
    renderSheet();

    const dialog = screen.getByRole("dialog", { name: "Ordenar por" });

    expect(dialog).toBeVisible();
  });
});
