import { type NextRequest, NextResponse } from "next/server";

import { findCronEnv } from "@/config/env";
import { isCronAuthorized } from "@/security/cron-secret";
import { logger } from "@/shared/logger";

const HTTP_UNAUTHORIZED = 401;

/**
 * Lo común a los crons de Vercel (`vercel.json`): solo con `Authorization: Bearer <CRON_SECRET>`, y responden solo
 * cantidades, nada de los usuarios (`05` design.md §15).
 */
export async function runCron(
  request: NextRequest,
  name: string,
  job: () => Promise<Readonly<Record<string, number>>>,
): Promise<NextResponse> {
  const env = findCronEnv();

  if (!env) {
    logger.error(`Falta CRON_SECRET: el cron ${name} no corre`);
    return new NextResponse(null, { status: HTTP_UNAUTHORIZED });
  }

  if (!isCronAuthorized(request.headers.get("authorization"), env.CRON_SECRET)) {
    return new NextResponse(null, { status: HTTP_UNAUTHORIZED });
  }

  const summary = await job();
  logger.info(`Cron ${name}`, summary);
  return NextResponse.json(summary);
}
