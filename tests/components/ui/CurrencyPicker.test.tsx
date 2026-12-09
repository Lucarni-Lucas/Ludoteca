import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CurrencyPicker } from "@/components/ui/CurrencyPicker";
import { currencyOptions } from "@/hooks/use-currencies";

import { renderWithIntl } from "../../i18n/render-with-intl";

function renderPicker(value: string | null = null, locale: "es" | "en" = "es") {
  const onChange = vi.fn();
  renderWithIntl(<CurrencyPicker label="Moneda (opcional)" value={value} onChange={onChange} />, { locale });
  return onChange;
}

describe("CurrencyPicker", () => {
  it("Buscar una moneda", async () => {
    const onChange = renderPicker();
    await userEvent.click(screen.getByRole("button", { name: "Elegí la moneda" }));

    await userEvent.type(screen.getByRole("searchbox", { name: "Buscar moneda" }), "euro");
    await userEvent.click(screen.getByRole("button", { name: "EUR · Euro" }));

    expect(onChange).toHaveBeenCalledWith("EUR");
    expect(screen.queryByRole("searchbox", { name: "Buscar moneda" })).not.toBeInTheDocument();
  });

  it("pone ARS y USD primero", async () => {
    renderPicker();

    await userEvent.click(screen.getByRole("button", { name: "Elegí la moneda" }));

    const options = within(screen.getByRole("list", { name: "Monedas" })).getAllByRole("button");
    expect(options.slice(0, 2).map((option) => option.textContent)).toEqual([
      "ARS · Peso argentino",
      "USD · Dólar estadounidense",
    ]);
  });

  it("muestra la moneda elegida con su nombre", () => {
    renderPicker("ARS");

    expect(screen.getByRole("button", { name: "ARS · Peso argentino" })).toBeInTheDocument();
  });

  it("muestra los nombres en inglés con la interfaz en inglés", async () => {
    renderPicker(null, "en");

    await userEvent.click(screen.getByRole("button", { name: "Choose the currency" }));

    expect(screen.getByRole("button", { name: "USD · US Dollar" })).toBeInTheDocument();
  });

  it("no arma la lista hasta que se despliega", () => {
    renderPicker();

    expect(screen.queryByRole("list", { name: "Monedas" })).not.toBeInTheDocument();
  });
});

describe("currencyOptions", () => {
  it("sin supportedValuesOf quedan ARS y USD", () => {
    const intl = { DisplayNames: Intl.DisplayNames };

    const options = currencyOptions("es", intl);

    expect(options.map(({ code }) => code)).toEqual(["ARS", "USD"]);
  });
});
