import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LibraryLoading } from "@/components/library/LibraryLoading";

import { renderWithIntl } from "../../i18n/render-with-intl";

describe("LibraryLoading", () => {
  it("muestra el título, el consejo y bloques en el lugar de los juegos", () => {
    const { container } = renderWithIntl(<LibraryLoading />);

    expect(screen.getByRole("heading", { level: 1, name: "Mis juegos" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Consejo: podés traer tu biblioteca de Steam desde Importar.");
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(container.querySelectorAll("[data-placeholder]").length).toBeGreaterThan(0);
  });

  it("los controles se ven sin cantidades y no se pueden tocar", () => {
    renderWithIntl(<LibraryLoading />);

    const groups = screen.getByRole("group", { name: "Grupo de estados", hidden: true });

    expect(groups).toHaveTextContent("TodosEn cursoSin empezarTerminadoDejado");
    expect(groups.closest("[inert]")).not.toBeNull();
    expect(screen.getByRole("button", { name: "Seleccionar", hidden: true }).closest("[inert]")).not.toBeNull();
  });

  it("da el consejo en inglés", () => {
    renderWithIntl(<LibraryLoading />, { locale: "en" });

    expect(screen.getByRole("status")).toHaveTextContent("Tip: you can bring in your Steam library from Import.");
  });
});
