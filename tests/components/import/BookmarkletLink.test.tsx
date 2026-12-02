import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { BookmarkletLink } from "@/components/import/BookmarkletLink";

const CODE = "javascript:void%20(alert(1))";

function renderLink() {
  render(<BookmarkletLink code={CODE} label="Exportar de IGN" dragHint="Arrastralo a tu barra de favoritos." />);
}

describe("BookmarkletLink", () => {
  it("es un link nativo con el marcador puesto después de montar", () => {
    renderLink();

    const link = screen.getByRole("link", { name: "Exportar de IGN" });

    expect(link).toHaveAttribute("href", CODE);
  });

  it("conserva el marcador después de volver a dibujarse con el aviso", async () => {
    renderLink();

    await userEvent.click(screen.getByRole("link", { name: "Exportar de IGN" }));

    expect(screen.getByRole("status")).toHaveTextContent("Arrastralo a tu barra de favoritos.");
    expect(screen.getByRole("link", { name: "Exportar de IGN" })).toHaveAttribute("href", CODE);
  });
});
