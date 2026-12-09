"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireSessionUser } from "@/security/session";
import type { PriceSeenInput } from "@/service/game/price-seen-service";
import { getPriceSeenService } from "@/service/game/instance";
import { type ActionResult, toActionResult } from "@/shared/action-result";
import { parseInput } from "@/shared/parse-input";

import { type PriceSeenFormInput, priceSeenSchema } from "./game-schemas";

const idSchema = z.uuid();

function toInput(values: PriceSeenFormInput): PriceSeenInput {
  const input = parseInput(priceSeenSchema, values);

  return {
    store: input.storeId === null ? { otherName: input.otherStoreName ?? "" } : { storeId: input.storeId },
    url: input.url,
    price: input.price,
    currency: input.currency,
    seenOn: input.seenOn,
  };
}

/** Lo anotado se ve en la ficha, en la tarjeta de la biblioteca y en «¿Lo tengo?». */
function refresh(gameId: string): void {
  revalidatePath(`/games/${gameId}`);
  revalidatePath("/library");
  revalidatePath("/check");
}

export async function addPriceSeenAction(gameId: string, values: PriceSeenFormInput): Promise<ActionResult<void>> {
  const user = await requireSessionUser();

  return toActionResult(async () => {
    const id = parseInput(idSchema, gameId);

    await getPriceSeenService().add(user.id, id, toInput(values));
    refresh(id);
  });
}

export async function updatePriceSeenAction(
  gameId: string,
  priceSeenId: string,
  values: PriceSeenFormInput,
): Promise<ActionResult<void>> {
  const user = await requireSessionUser();

  return toActionResult(async () => {
    const [game, id] = [parseInput(idSchema, gameId), parseInput(idSchema, priceSeenId)];

    await getPriceSeenService().update(user.id, id, toInput(values));
    refresh(game);
  });
}

export async function removePriceSeenAction(gameId: string, priceSeenId: string): Promise<ActionResult<void>> {
  const user = await requireSessionUser();

  return toActionResult(async () => {
    const [game, id] = [parseInput(idSchema, gameId), parseInput(idSchema, priceSeenId)];

    await getPriceSeenService().remove(user.id, id);
    refresh(game);
  });
}
