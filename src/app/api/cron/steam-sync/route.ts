import type { NextRequest, NextResponse } from "next/server";

import { getSteamSyncService } from "@/service/store/instance";

import { runCron } from "../run-cron";

// Una cuenta es un pedido a Steam y, a veces, unos pocos a IGDB: 60 s dejan margen dentro de los 300 s de Hobby.
export const maxDuration = 60;

/** El cron diario de Vercel (`vercel.json`). Responde solo cantidades: nada de los usuarios (`05` design.md §15). */
export function GET(request: NextRequest): Promise<NextResponse> {
  return runCron(request, "de Steam", () => getSteamSyncService().syncAll());
}
