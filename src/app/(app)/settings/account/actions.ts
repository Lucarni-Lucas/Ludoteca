"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getRequestLocale } from "@/i18n/locale";
import { LOCALES } from "@/model/account/locale";
import type { LocaleChange } from "@/model/account/settings";
import { signOutCurrentDevice } from "@/security/auth";
import { requireSessionUser } from "@/security/session";
import { getPreferencesService, getSettingsService } from "@/service/account/instance";
import { type ActionFailure, type ActionResult, toActionResult } from "@/shared/action-result";
import { parseInput } from "@/shared/parse-input";

const localeSchema = z.enum(LOCALES);

export async function signOutAction(): Promise<ActionFailure> {
  await requireSessionUser();

  const result = await toActionResult(signOutCurrentDevice);

  if (result.ok) {
    redirect("/login");
  }

  return result;
}

export async function chooseLocaleAction(locale: string): Promise<ActionResult<LocaleChange>> {
  const user = await requireSessionUser();

  return toActionResult(async () =>
    getSettingsService().chooseLocale(user.id, parseInput(localeSchema, locale), await getRequestLocale()),
  );
}

/** Refresca toda la app: al volver a la biblioteca o a una ficha ya se ve, sin recargar (`07` design.md §11). */
export async function setShowScoreLabelAction(on: boolean): Promise<ActionResult<void>> {
  const user = await requireSessionUser();

  return toActionResult(async () => {
    await getPreferencesService().setShowScoreLabel(user.id, parseInput(z.boolean(), on));
    revalidatePath("/", "layout");
  });
}
