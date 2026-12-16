import type { NextRequest, NextResponse } from "next/server";

import { getNoticeService } from "@/service/notification/instance";

import { runCron } from "../run-cron";

// Un pedido a Epic, tres a IGDB y los envíos: 60 s dejan margen dentro de los 300 s de Hobby.
export const maxDuration = 60;

/** El cron de las 14 de Argentina, apenas Epic cambia los gratis (`09` design.md §11). */
export function GET(request: NextRequest): Promise<NextResponse> {
  return runCron(request, "de los gratis de Epic", () => getNoticeService().runEpicFree());
}
