import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { GET } from "@/app/api/cron/steam-sync/route";

const { findCronEnv, syncAll, logError } = vi.hoisted(() => ({ findCronEnv: vi.fn(), syncAll: vi.fn(), logError: vi.fn() }));

vi.mock("@/config/env", () => ({ findCronEnv }));
vi.mock("@/service/store/instance", () => ({ getSteamSyncService: () => ({ syncAll }) }));
vi.mock("@/shared/logger", () => ({ logger: { error: logError, info: vi.fn(), warn: vi.fn() } }));

const SECRET = "un-secreto-de-prueba-largo";

function request(authorization?: string): NextRequest {
  const headers = authorization === undefined ? undefined : { authorization };
  return new NextRequest("http://localhost/api/cron/steam-sync", { headers });
}

describe("GET /api/cron/steam-sync", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    findCronEnv.mockReturnValue({ CRON_SECRET: SECRET });
    syncAll.mockResolvedValue({ synced: 1, failed: 0 });
  });

  it("rechaza un pedido sin encabezado y no sincroniza", async () => {
    const response = await GET(request());

    expect(response.status).toBe(401);
    expect(syncAll).not.toHaveBeenCalled();
  });

  it("rechaza un secreto equivocado", async () => {
    const response = await GET(request(`Bearer ${SECRET}-otro`));

    expect(response.status).toBe(401);
    expect(syncAll).not.toHaveBeenCalled();
  });

  it("rechaza el secreto sin el prefijo Bearer", async () => {
    const response = await GET(request(SECRET));

    expect(response.status).toBe(401);
  });

  it("sin CRON_SECRET configurado rechaza el pedido y registra el error", async () => {
    findCronEnv.mockReturnValue(null);

    const response = await GET(request(`Bearer ${SECRET}`));

    expect(response.status).toBe(401);
    expect(logError).toHaveBeenCalledWith(expect.stringContaining("CRON_SECRET"));
    expect(syncAll).not.toHaveBeenCalled();
  });

  it("con el secreto correcto sincroniza y responde solo las cantidades", async () => {
    const response = await GET(request(`Bearer ${SECRET}`));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ synced: 1, failed: 0 });
    expect(syncAll).toHaveBeenCalledTimes(1);
  });
});
