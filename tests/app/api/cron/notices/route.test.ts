import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { GET } from "@/app/api/cron/notices/route";

const { findCronEnv, runSubscriptions, logError } = vi.hoisted(() => ({ findCronEnv: vi.fn(), runSubscriptions: vi.fn(), logError: vi.fn() }));

vi.mock("@/config/env", () => ({ findCronEnv }));
vi.mock("@/service/notification/instance", () => ({ getNoticeService: () => ({ runSubscriptions }) }));
vi.mock("@/shared/logger", () => ({ logger: { error: logError, info: vi.fn(), warn: vi.fn() } }));

const SECRET = "un-secreto-de-prueba-largo";

function request(authorization?: string): NextRequest {
  const headers = authorization === undefined ? undefined : { authorization };
  return new NextRequest("http://localhost/api/cron/notices", { headers });
}

describe("GET /api/cron/notices", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    findCronEnv.mockReturnValue({ CRON_SECRET: SECRET });
    runSubscriptions.mockResolvedValue({ users: 2, sent: 1, failed: 0 });
  });

  it("rechaza un pedido sin encabezado y no manda nada", async () => {
    const response = await GET(request());

    expect(response.status).toBe(401);
    expect(runSubscriptions).not.toHaveBeenCalled();
  });

  it("rechaza un secreto equivocado", async () => {
    const response = await GET(request(`Bearer ${SECRET}-otro`));

    expect(response.status).toBe(401);
    expect(runSubscriptions).not.toHaveBeenCalled();
  });

  it("sin CRON_SECRET configurado rechaza el pedido y registra el error", async () => {
    findCronEnv.mockReturnValue(null);

    const response = await GET(request(`Bearer ${SECRET}`));

    expect(response.status).toBe(401);
    expect(logError).toHaveBeenCalledWith(expect.stringContaining("CRON_SECRET"));
    expect(runSubscriptions).not.toHaveBeenCalled();
  });

  it("con el secreto correcto corre y responde solo las cantidades", async () => {
    const response = await GET(request(`Bearer ${SECRET}`));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ users: 2, sent: 1, failed: 0 });
    expect(runSubscriptions).toHaveBeenCalledTimes(1);
  });
});
