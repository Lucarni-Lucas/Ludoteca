import { type NextRequest, NextResponse } from "next/server";

import { findCronEnv } from "@/config/env";
import { isCronAuthorized } from "@/security/cron-secret";
import { getSteamSyncService } from "@/service/store/instance";
import { logger } from "@/shared/logger";

// Una cuenta es un pedido a Steam y, a veces, unos pocos a IGDB: 60 s dejan margen dentro de los 300 s de Hobby.
export const maxDuration = 60;

const HTTP_UNAUTHORIZED = 401;

/** El cron diario de Vercel (`vercel.json`). Responde solo cantidades: nada de los usuarios (`05` design.md §15). */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const env = findCronEnv();

  if (!env) {
    logger.error("Falta CRON_SECRET: el cron de Steam no corre");
    return new NextResponse(null, { status: HTTP_UNAUTHORIZED });
  }

  if (!isCronAuthorized(request.headers.get("authorization"), env.CRON_SECRET)) {
    return new NextResponse(null, { status: HTTP_UNAUTHORIZED });
  }

  const summary = await getSteamSyncService().syncAll();
  logger.info("Sincronización diaria de Steam", summary);
  return NextResponse.json(summary);
}
