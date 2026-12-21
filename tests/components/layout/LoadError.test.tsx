import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { LoadError } from "@/components/layout/LoadError";

import { renderWithIntl } from "../../i18n/render-with-intl";

describe("LoadError", () => {
  it("avisa que los datos no cargaron", () => {
    const onRetry = vi.fn();

    renderWithIntl(<LoadError onRetry={onRetry} />);

    expect(screen.getByRole("alert")).toHaveTextContent("No pudimos cargar tus datos. Probá de nuevo.");
  });

  it("vuelve a pedir los datos con «Reintentar»", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    renderWithIntl(<LoadError onRetry={onRetry} />);

    await user.click(screen.getByRole("button", { name: "Reintentar" }));

    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("muestra «Game over… por ahora» como título", () => {
    const onRetry = vi.fn();

    renderWithIntl(<LoadError onRetry={onRetry} />);

    expect(screen.getByRole("heading", { level: 1, name: "Game over… por ahora" })).toBeInTheDocument();
  });
});
