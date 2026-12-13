import { NextResponse } from "next/server";

import { getRequestLocale } from "@/i18n/locale";
import { avatarInitial } from "@/model/account/avatar";
import { newSnapshot } from "@/model/device/snapshot";
import { getSessionUser } from "@/security/session";
import { getPreferencesService } from "@/service/account/instance";
import { getLibraryService } from "@/service/game/instance";
import { getStatusService } from "@/service/status/instance";
import { toActionFailure, toActionResult } from "@/shared/action-result";
import { UnauthenticatedError } from "@/shared/app-error";
import { clock } from "@/shared/clock";

// Usa la base: corta mucho antes de los 300 s por defecto de Vercel (design.md §17).
export const maxDuration = 20;

const HTTP_UNAUTHORIZED = 401;

/**
 * La copia de la biblioteca para leer sin conexión (`08` design.md §6): los mismos servicios que la biblioteca,
 * en una sola descarga con una sola fecha. La pide el navegador, nunca el service worker.
 */
export async function GET(): Promise<NextResponse> {
  const user = await getSessionUser();

  if (!user) {
    return NextResponse.json(await toActionFailure(new UnauthenticatedError()), { status: HTTP_UNAUTHORIZED });
  }

  const result = await toActionResult(async () => {
    const [games, statusGroups, preferences, locale] = await Promise.all([
      getLibraryService().listLibrary(user.id),
      getStatusService().listGrouped(user.id),
      getPreferencesService().getPreferences(user.id),
      getRequestLocale(),
    ]);

    return newSnapshot({
      userId: user.id,
      savedAt: clock.now().toISOString(),
      locale,
      avatarInitial: avatarInitial(user),
      showScoreLabel: preferences.showScoreLabel,
      statusGroups,
      games,
    });
  });

  return NextResponse.json(result);
}
