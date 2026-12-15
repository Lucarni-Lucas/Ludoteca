import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SubscriptionSummary } from "@/components/subscription/SubscriptionSummary";
import type { CurrencyTotal } from "@/model/subscription/totals";

import { renderWithIntl } from "../../i18n/render-with-intl";
import { TODAY } from "./subscription-fixtures";

function renderSummary(totals: readonly CurrencyTotal[], extra: Partial<Parameters<typeof SubscriptionSummary>[0]> = {}) {
  renderWithIntl(
    <SubscriptionSummary totals={totals} nextCharge={null} nextExpiry={null} expirySoon={false} chargeNoticeDays={3} today={TODAY} {...extra} />,
  );
}

describe("SubscriptionSummary", () => {
  it("Mensual más anual", () => {
    renderSummary([{ currency: "ARS", amount: 2000, count: 2, missingPrices: 0 }]);

    const card = screen.getByRole("region", { name: "Por mes en ARS" });

    expect(card).toHaveTextContent("Por mes en ARS");
    expect(card).toHaveTextContent("ARS 2000");
    expect(card).toHaveTextContent("2 suscripciones");
  });

  it("Dos monedas", () => {
    renderSummary([
      { currency: "ARS", amount: 2000, count: 2, missingPrices: 0 },
      { currency: "USD", amount: 12, count: 1, missingPrices: 0 },
    ]);

    const cards = [screen.getByRole("region", { name: "Por mes en ARS" }), screen.getByRole("region", { name: "Por mes en USD" })];

    expect(cards[0]).toHaveTextContent("ARS 2000");
    expect(cards[1]).toHaveTextContent("USD 12");
  });

  it("Precio sin cargar", () => {
    renderSummary([{ currency: "USD", amount: 0, count: 1, missingPrices: 1 }]);

    const card = screen.getByRole("region", { name: "Por mes en USD" });

    expect(card).toHaveTextContent("USD —");
    expect(card).toHaveTextContent("Cargá el precio en la lista");
  });

  it("Tarjetas de resumen", () => {
    renderSummary([], {
      nextCharge: { id: "gp", name: "Game Pass", date: "2025-11-18", daysLeft: 13 },
      nextExpiry: { id: "ubi", name: "Ubisoft+", date: "2025-11-22", daysLeft: 17 },
    });

    const charge = screen.getByRole("region", { name: "Próximo cobro" });
    const expiry = screen.getByRole("region", { name: "Próximo vencimiento" });

    expect(charge).toHaveTextContent("Game Pass · 18 nov");
    expect(charge).toHaveTextContent("En 13 días · te avisamos 3 días antes");
    expect(expiry).toHaveTextContent("Ubisoft+ · 22 nov");
    expect(expiry).toHaveTextContent("Faltan 17 días · no se renueva");
  });

  it("en inglés, con el punto decimal", () => {
    renderWithIntl(
      <SubscriptionSummary totals={[{ currency: "USD", amount: 12.5, count: 1, missingPrices: 0 }]} nextCharge={null} nextExpiry={null} expirySoon={false} chargeNoticeDays={3} today={TODAY} />,
      { locale: "en" },
    );

    const card = screen.getByRole("region", { name: "Per month in USD" });

    expect(card).toHaveTextContent("USD 12.50");
  });
});
