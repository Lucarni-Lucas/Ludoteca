import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SettingsNav } from "@/components/account/SettingsNav";

import { renderWithIntl } from "../../i18n/render-with-intl";

const navigation = vi.hoisted(() => ({ pathname: "/settings/account" }));

vi.mock("next/navigation", () => ({ usePathname: () => navigation.pathname }));

describe("SettingsNav", () => {
  beforeEach(() => {
    navigation.pathname = "/settings/account";
  });

  it("ofrece Cuenta, marcada como actual, e Importar", () => {
    const names = ["Estados y motivos", "Avisos", "Cuenta", "Importar"];

    renderWithIntl(<SettingsNav />);

    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual(names);
    expect(screen.getByRole("link", { name: "Cuenta" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Importar" })).toHaveAttribute("href", "/import");
    expect(screen.getByRole("link", { name: "Importar" })).not.toHaveAttribute("aria-current");
  });

  it("en Estados y motivos marca esa opción como actual", () => {
    navigation.pathname = "/settings/statuses";

    renderWithIntl(<SettingsNav />);

    expect(screen.getByRole("link", { name: "Estados y motivos" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Estados y motivos" })).toHaveAttribute("href", "/settings/statuses");
    expect(screen.getByRole("link", { name: "Cuenta" })).not.toHaveAttribute("aria-current");
  });

  it("en Avisos marca esa opción como actual", () => {
    navigation.pathname = "/settings/notices";

    renderWithIntl(<SettingsNav />);

    expect(screen.getByRole("link", { name: "Avisos" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Avisos" })).toHaveAttribute("href", "/settings/notices");
    expect(screen.getByRole("link", { name: "Cuenta" })).not.toHaveAttribute("aria-current");
  });
});
