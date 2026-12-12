import { beforeEach, describe, expect, it, vi } from "vitest";

import { setShowScoreLabelAction } from "@/app/(app)/settings/account/actions";

const { requireSessionUser, setShowScoreLabel, revalidatePath } = vi.hoisted(() => ({
  requireSessionUser: vi.fn(async () => ({ id: "usuario", email: "lucas@example.com", name: null })),
  setShowScoreLabel: vi.fn(async () => undefined),
  revalidatePath: vi.fn(),
}));

vi.mock("@/security/session", () => ({ requireSessionUser }));
vi.mock("@/security/auth", () => ({ signOutCurrentDevice: vi.fn() }));
vi.mock("@/service/account/instance", () => ({ getPreferencesService: () => ({ setShowScoreLabel }), getSettingsService: () => ({}) }));
vi.mock("@/i18n/locale", () => ({ getRequestLocale: async () => "es" }));
vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

describe("setShowScoreLabelAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("Prender las etiquetas: guarda y refresca toda la app, así la biblioteca y la ficha ya la muestran", async () => {
    const on = true;

    const result = await setShowScoreLabelAction(on);

    expect(result).toEqual({ ok: true, data: undefined });
    expect(setShowScoreLabel).toHaveBeenCalledWith("usuario", true);
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
  });

  it("rechaza algo que no es sí o no", async () => {
    const value = "sí" as unknown as boolean;

    const result = await setShowScoreLabelAction(value);

    expect(result).toMatchObject({ ok: false, error: { code: "INVALID_REQUEST" } });
    expect(setShowScoreLabel).not.toHaveBeenCalled();
  });
});
