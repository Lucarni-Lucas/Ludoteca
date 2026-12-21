import { screen, within } from "@testing-library/react";

/** Lo que dice la ventanita de las copias, una línea por copia. Está en la página aunque esté cerrada. */
export function copiesNote(name: string | RegExp = /dónde tenés|where you have/): (string | null)[] {
  const button = screen.getByRole("button", { name });
  const note = document.getElementById(button.getAttribute("popovertarget") ?? "") as HTMLElement;

  return within(note)
    .getAllByRole("listitem", { hidden: true })
    .map((copy) => copy.textContent);
}
