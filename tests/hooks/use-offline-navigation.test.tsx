import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useOfflineNavigation } from "@/hooks/use-offline-navigation";

const HADES_PATH = "/games/6f1c2a8e-3b4d-4e5f-9a0b-1c2d3e4f5a6b";

function Links() {
  useOfflineNavigation();

  return (
    <>
      <a href={HADES_PATH}>Hades</a>
      <a href="/library" target="_blank">
        Biblioteca en otra pestaña
      </a>
      <a href="https://www.igdb.com/games/hades">IGDB</a>
    </>
  );
}

let fetchSpy: ReturnType<typeof vi.spyOn>;
let pushState: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  window.history.replaceState(null, "", "/library");
  fetchSpy = vi.spyOn(globalThis, "fetch");
  pushState = vi.spyOn(window.history, "pushState");
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useOfflineNavigation", () => {
  it("un clic en la tarjeta de Hades pinta su ficha con pushState y sin pedir nada", async () => {
    render(<Links />);

    await userEvent.click(screen.getByRole("link", { name: "Hades" }));

    expect(window.location.pathname).toBe(HADES_PATH);
    expect(pushState).toHaveBeenCalledWith(null, "", HADES_PATH);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("atrás vuelve a la biblioteca", async () => {
    render(<Links />);
    await userEvent.click(screen.getByRole("link", { name: "Hades" }));
    const popped = new Promise((resolve) => window.addEventListener("popstate", resolve, { once: true }));

    window.history.back();
    await popped;

    expect(window.location.pathname).toBe("/library");
  });

  it("no intercepta un clic con Ctrl", async () => {
    render(<Links />);

    fireEvent.click(screen.getByRole("link", { name: "Hades" }), { ctrlKey: true });

    expect(pushState).not.toHaveBeenCalled();
  });

  it("no intercepta un link que abre otra pestaña", async () => {
    render(<Links />);

    await userEvent.click(screen.getByRole("link", { name: "Biblioteca en otra pestaña" }));

    expect(pushState).not.toHaveBeenCalled();
  });

  it("no intercepta un link externo", async () => {
    render(<Links />);

    await userEvent.click(screen.getByRole("link", { name: "IGDB" }));

    expect(pushState).not.toHaveBeenCalled();
  });
});
