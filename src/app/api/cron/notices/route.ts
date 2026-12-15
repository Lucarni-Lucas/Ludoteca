import type { NextRequest, NextResponse } from "next/server";

import { getNoticeService } from "@/service/notification/instance";

import { runCron } from "../run-cron";

// Poner al día y mandar los avisos de unos pocos usuarios entra holgado en 60 s, dentro de los 300 s de Hobby.
export const maxDuration = 60;

/** El cron de las 10 de Argentina: cobros y vencimientos (`09` design.md §11). */
export function GET(request: NextRequest): Promise<NextResponse> {
  return runCron(request, "de cobros y vencimientos", () => getNoticeService().runSubscriptions());
}
