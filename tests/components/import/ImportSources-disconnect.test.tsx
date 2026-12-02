import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ImportSources, type ImportSourcesProps } from "@/components/import/ImportSources";

import { renderWithIntl } from "../../i18n/render-with-intl";

function props(overrides: Partial<ImportSourcesProps> = {}): ImportSourcesProps {
  return {
    summaries: {},
    feedback: {},
    busy: null,
    steamAccountId: "76561197960287930",
    steamConfigured: true,
    steamMissingMessage: "Falta configurar la clave de Steam.",
    onUpload: vi.fn(),
    onConnectSteam: vi.fn(),
    onRefreshSteam: vi.fn(),
    onDisconnectSteam: vi.fn(),
    ...overrides,
  };
}

describe("ImportSources, desconectar Steam", () => {
  it("ofrece «Desconectar» en la cuenta conectada", async () => {
    const values = props();
    renderWithIntl(<ImportSources {...values} />);

    await userEvent.click(within(screen.getByRole("article", { name: "Steam" })).getByRole("button", { name: "Desconectar" }));

    expect(values.onDisconnectSteam).toHaveBeenCalledTimes(1);
  });

  it("sin cuenta conectada vuelve el campo para conectar y no ofrece «Desconectar»", () => {
    renderWithIntl(<ImportSources {...props({ steamAccountId: null })} />);

    const steam = screen.getByRole("article", { name: "Steam" });

    expect(within(steam).getByLabelText("Link de tu perfil o SteamID")).toBeInTheDocument();
    expect(within(steam).queryByRole("button", { name: "Desconectar" })).not.toBeInTheDocument();
  });
});
