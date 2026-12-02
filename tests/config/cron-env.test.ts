import { afterEach, describe, expect, it, vi } from "vitest";

import { parseCronEnv } from "@/config/env";

describe("parseCronEnv", () => {
  it("devuelve el secreto que se le pasa", () => {
    const source = { CRON_SECRET: "secreto-del-cron" };

    const env = parseCronEnv(source);

    expect(env).toEqual(source);
  });

  it("nombra CRON_SECRET cuando falta", () => {
    const source = {};

    const parse = () => parseCronEnv(source);

    expect(parse).toThrow(/CRON_SECRET/);
  });

  it("rechaza un secreto vacío", () => {
    const source = { CRON_SECRET: "" };

    const parse = () => parseCronEnv(source);

    expect(parse).toThrow(/CRON_SECRET/);
  });
});

describe("findCronEnv", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("devuelve null cuando falta el secreto, sin lanzar", async () => {
    vi.stubEnv("CRON_SECRET", "");
    const { findCronEnv } = await import("@/config/env");

    const env = findCronEnv();

    expect(env).toBeNull();
  });

  it("devuelve el secreto cuando está configurado", async () => {
    vi.stubEnv("CRON_SECRET", "secreto-del-cron");
    const { findCronEnv } = await import("@/config/env");

    const env = findCronEnv();

    expect(env).toEqual({ CRON_SECRET: "secreto-del-cron" });
  });
});
