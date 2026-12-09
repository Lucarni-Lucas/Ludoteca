"use server";

import { revalidatePath } from "next/cache";

import { requireSessionUser } from "@/security/session";
import { getDuplicateService } from "@/service/game/instance";
import { type ActionResult, toActionResult } from "@/shared/action-result";
import { parseInput } from "@/shared/parse-input";

import { stopDuplicateWarningSchema } from "./duplicate-schemas";

/**
 * «No avisar más» manda un id y «No avisar por ninguno», todos los del aviso: es la misma operación (`06` design.md §2).
 * En un módulo propio y no en `actions.ts`: así la pantalla de la biblioteca no cambia de dependencias.
 */
export async function stopDuplicateWarningAction(gameIds: string[]): Promise<ActionResult<void>> {
  const user = await requireSessionUser();

  return toActionResult(async () => {
    const ids = parseInput(stopDuplicateWarningSchema, gameIds);

    await getDuplicateService().setWarning(user.id, ids, false);
    revalidatePath("/library");
  });
}
