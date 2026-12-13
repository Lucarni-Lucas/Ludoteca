import { beforeEach, describe, expect, it, vi } from "vitest";

import { GET } from "@/app/api/offline/snapshot/route";
import { SNAPSHOT_VERSION } from "@/model/device/snapshot";
import { groupStatuses } from "@/model/status/status";
import { DatabaseUnavailableError } from "@/shared/app-error";

import { CIVILIZATION, GTA, SAVED_AT } from "../../../../device/device-fixtures";
import { STATUSES } from "../../../../model/game/library-fixtures";

const { getSessionUser, listLibrary, listGrouped, getPreferences } = vi.hoisted(() => ({
  getSessionUser: vi.fn(),
  listLibrary: vi.fn(),
  listGrouped: vi.fn(),
  getPreferences: vi.fn(),
}));

vi.mock("@/security/session", () => ({ getSessionUser }));
vi.mock("@/service/game/instance", () => ({ getLibraryService: () => ({ listLibrary }) }));
vi.mock("@/service/status/instance", () => ({ getStatusService: () => ({ listGrouped }) }));
vi.mock("@/service/account/instance", () => ({ getPreferencesService: () => ({ getPreferences }) }));
vi.mock("@/i18n/locale", () => ({ getRequestLocale: async () => "es" }));
vi.mock("@/shared/clock", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/shared/clock")>();
  return { ...original, clock: original.createClock(() => new Date(SAVED_AT)) };
});

const USER = { id: "usuario-a", email: "lucas@example.com", name: "Lucas" };
const STATUS_GROUPS = groupStatuses(STATUSES);

describe("GET /api/offline/snapshot", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getSessionUser.mockResolvedValue(USER);
    listLibrary.mockResolvedValue([CIVILIZATION, GTA]);
    listGrouped.mockResolvedValue(STATUS_GROUPS);
    getPreferences.mockResolvedValue({ showScoreLabel: false });
  });

  it("devuelve la copia con los juegos, sus nombres alternativos, los estados y showScoreLabel", async () => {
    const expected = {
      version: SNAPSHOT_VERSION,
      userId: "usuario-a",
      savedAt: SAVED_AT,
      locale: "es",
      avatarInitial: "L",
      showScoreLabel: false,
      statusGroups: STATUS_GROUPS,
      games: [CIVILIZATION, GTA],
    };

    const response = await GET();

    const body = await response.json();
    expect(body).toEqual({ ok: true, data: expected });
    expect(body.data.games[1].alternativeNames).toEqual(["GTA 5", "GTA V"]);
  });

  it("llama a los servicios con el id del usuario de la sesión y no con otro", async () => {
    getSessionUser.mockResolvedValue({ ...USER, id: "usuario-b" });

    await GET();

    expect(listLibrary).toHaveBeenCalledWith("usuario-b");
    expect(listGrouped).toHaveBeenCalledWith("usuario-b");
    expect(getPreferences).toHaveBeenCalledWith("usuario-b");
  });

  it("rechaza un pedido sin sesión y no lee la base", async () => {
    getSessionUser.mockResolvedValue(null);

    const response = await GET();

    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({ ok: false, error: { code: "UNAUTHENTICATED" } });
    expect(listLibrary).not.toHaveBeenCalled();
  });

  it("devuelve el error con nombre si la base no responde", async () => {
    listLibrary.mockRejectedValue(new DatabaseUnavailableError());

    const response = await GET();

    expect(await response.json()).toMatchObject({ ok: false, error: { code: "DATABASE_UNAVAILABLE" } });
  });
});
