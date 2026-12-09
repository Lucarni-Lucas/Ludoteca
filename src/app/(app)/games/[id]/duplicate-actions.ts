"use server";

import { revalidatePath } from "next/cache";

import { requireSessionUser } from "@/security/session";
import { getDuplicateService } from "@/service/game/instance";
import { type ActionResult, toActionResult } from "@/shared/action-result";
import { parseInput } from "@/shared/parse-input";

import { duplicateWarningSchema } from "./game-schemas";

/** El interruptor «Avisar si está repetido» de la ficha (`06` design.md §10). */
export async function setDuplicateWarningAction(gameId: string, on: boolean): Promise<ActionResult<void>> {
  const user = await requireSessionUser();

  return toActionResult(async () => {
    const input = parseInput(duplicateWarningSchema, { gameId, on });

    await getDuplicateService().setWarning(user.id, [input.gameId], input.on);
    revalidatePath(`/games/${input.gameId}`);
    revalidatePath("/library");
  });
}
