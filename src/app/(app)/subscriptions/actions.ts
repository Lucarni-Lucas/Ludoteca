"use server";

import { revalidatePath } from "next/cache";

import { requireSessionUser } from "@/security/session";
import { getSubscriptionService } from "@/service/subscription/instance";
import type { SubscriptionsScreen } from "@/service/subscription/subscription-service";
import { type ActionResult, toActionResult } from "@/shared/action-result";
import { parseInput } from "@/shared/parse-input";

import {
  linkCopiesSchema,
  priceSchema,
  reactivationSchema,
  subscriptionEditSchema,
  type SubscriptionEditFormInput,
  type SubscriptionFormInput,
  subscriptionIdSchema,
  subscriptionInputSchema,
} from "./subscription-schemas";

const LIBRARY_PATH = "/library";

/** Cada acción devuelve la pantalla ya actualizada. */
async function screenAfter(userId: string, change: () => Promise<unknown>): Promise<SubscriptionsScreen> {
  await change();
  return getSubscriptionService().getScreen(userId);
}

export async function addSubscriptionAction(values: SubscriptionFormInput): Promise<ActionResult<SubscriptionsScreen>> {
  const user = await requireSessionUser();

  return toActionResult(() => screenAfter(user.id, () => getSubscriptionService().add(user.id, parseInput(subscriptionInputSchema, values))));
}

export async function editSubscriptionAction(
  id: string,
  values: SubscriptionEditFormInput,
): Promise<ActionResult<SubscriptionsScreen>> {
  const user = await requireSessionUser();

  return toActionResult(() =>
    screenAfter(user.id, () =>
      getSubscriptionService().edit(user.id, parseInput(subscriptionIdSchema, id), parseInput(subscriptionEditSchema, values)),
    ),
  );
}

/** El precio de la lista, que se guarda al salir del campo; vacío es «sin cargar». */
export async function setSubscriptionPriceAction(id: string, price: string): Promise<ActionResult<SubscriptionsScreen>> {
  const user = await requireSessionUser();

  return toActionResult(() =>
    screenAfter(user.id, () => getSubscriptionService().setPrice(user.id, parseInput(subscriptionIdSchema, id), parseInput(priceSchema, price))),
  );
}

export async function endSubscriptionAction(id: string): Promise<ActionResult<SubscriptionsScreen>> {
  const user = await requireSessionUser();

  return toActionResult(async () => {
    const screen = await screenAfter(user.id, () => getSubscriptionService().end(user.id, parseInput(subscriptionIdSchema, id)));
    // Sus copias pasaron a «Ya no lo tengo»: la biblioteca y «¿Lo tengo?» cambian.
    revalidatePath(LIBRARY_PATH);
    return screen;
  });
}

export async function reactivateSubscriptionAction(id: string, expiresOn: string | null): Promise<ActionResult<SubscriptionsScreen>> {
  const user = await requireSessionUser();

  return toActionResult(async () => {
    const screen = await screenAfter(user.id, () =>
      getSubscriptionService().reactivate(user.id, parseInput(subscriptionIdSchema, id), parseInput(reactivationSchema, expiresOn)),
    );
    revalidatePath(LIBRARY_PATH);
    return screen;
  });
}

export type LinkOutcome = Readonly<{ linked: number; screen: SubscriptionsScreen }>;

export async function linkCopiesAction(id: string, copyIds: string[]): Promise<ActionResult<LinkOutcome>> {
  const user = await requireSessionUser();

  return toActionResult(async () => {
    const linked = await getSubscriptionService().linkCopies(user.id, parseInput(subscriptionIdSchema, id), parseInput(linkCopiesSchema, copyIds));
    return { linked, screen: await getSubscriptionService().getScreen(user.id) };
  });
}
