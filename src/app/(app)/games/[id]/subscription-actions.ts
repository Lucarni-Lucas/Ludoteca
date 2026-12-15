"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireSessionUser } from "@/security/session";
import { getSubscriptionService } from "@/service/subscription/instance";
import { type ActionResult, toActionResult } from "@/shared/action-result";
import { parseInput } from "@/shared/parse-input";

const idSchema = z.uuid();

/**
 * «Vincular» o «Cambiar» en una copia Suscripción de la ficha; `null` la deja sin vincular (`09` design.md §7). Va
 * aparte de `actions.ts`: la ficha la recibe por prop, como la nota del abandono.
 */
export async function linkCopySubscriptionAction(gameId: string, copyId: string, subscriptionId: string | null): Promise<ActionResult<void>> {
  const user = await requireSessionUser();

  return toActionResult(async () => {
    const id = parseInput(idSchema, gameId);
    await getSubscriptionService().linkCopy(user.id, parseInput(idSchema, copyId), parseInput(idSchema.nullable(), subscriptionId));
    revalidatePath(`/games/${id}`);
    revalidatePath("/subscriptions");
  });
}
