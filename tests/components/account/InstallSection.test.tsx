import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { InstallSection } from "@/components/account/InstallSection";

import { renderWithIntl } from "../../i18n/render-with-intl";

const IOS_STEPS = "En Safari, tocá Compartir y después «Agregar a inicio».";
const UNSUPPORTED =
  "Ludoteca se instala desde Chrome o Edge, en Android y en la PC, y desde Safari en iPhone. Si ya la instalaste, abrila desde su ícono.";

describe("InstallSection", () => {
  it("Instalar desde Ajustes: el botón abre la instalación del navegador", async () => {
    const onInstall = vi.fn();
    renderWithIntl(<InstallSection option="prompt" onInstall={onInstall} />);

    await userEvent.click(screen.getByRole("button", { name: "Instalar la app" }));

    expect(onInstall).toHaveBeenCalledOnce();
  });

  it("Pasos en iPhone: los pasos y no el botón", () => {
    renderWithIntl(<InstallSection option="iosSteps" onInstall={vi.fn()} />);

    expect(screen.getByText(IOS_STEPS)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Instalar la app" })).not.toBeInTheDocument();
  });

  it("Ya instalada: no hay sección", () => {
    renderWithIntl(<InstallSection option="installed" onInstall={vi.fn()} />);

    expect(screen.queryByRole("heading", { name: "Instalar la app" })).not.toBeInTheDocument();
  });

  it("sin evento ni iPhone dice en qué navegadores se instala", () => {
    renderWithIntl(<InstallSection option="unsupported" onInstall={vi.fn()} />);

    expect(screen.getByText(UNSUPPORTED)).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("antes de saber la plataforma no pinta nada", () => {
    renderWithIntl(<InstallSection option={null} onInstall={vi.fn()} />);

    expect(screen.queryByRole("heading", { name: "Instalar la app" })).not.toBeInTheDocument();
  });

  it("en inglés dice los pasos de Safari", () => {
    renderWithIntl(<InstallSection option="iosSteps" onInstall={vi.fn()} />, { locale: "en" });

    expect(screen.getByText("In Safari, tap Share and then “Add to Home Screen”.")).toBeInTheDocument();
  });
});
