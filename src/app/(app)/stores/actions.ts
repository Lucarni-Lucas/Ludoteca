"use server";

import { revalidatePath } from "next/cache";

import type { LostReason } from "@/model/copy/copy";
import type { SteamSyncResult } from "@/model/store/steam-sync";
import { requireSessionUser } from "@/security/session";
import { getCopyService } from "@/service/copy/instance";
import { getSteamSyncService, getStoreService } from "@/service/store/instance";
import type { FamilyExit, StoresView } from "@/service/store/store-service";
import { type ActionResult, toActionResult } from "@/shared/action-result";
import { parseInput } from "@/shared/parse-input";

import { copyIdsSchema, markLostSchema } from "./stores-schemas";

const LIBRARY_PATH = "/library";

export type SyncOutcome = Readonly<{ result: SteamSyncResult; view: StoresView }>;

export type FamilyExitOutcome = Readonly<{ exit: FamilyExit; view: StoresView }>;

/** «Sincronizar ahora»: corre lo mismo que el cron y devuelve la pantalla ya actualizada. */
export async function syncSteamAction(): Promise<ActionResult<SyncOutcome>> {
  const user = await requireSessionUser();

  return toActionResult(async () => {
    const result = await getSteamSyncService().syncUser(user.id);
    revalidatePath(LIBRARY_PATH);
    return { result, view: await getStoreService().getStoresView(user.id) };
  });
}

export async function disconnectSteamAction(): Promise<ActionResult<StoresView>> {
  const user = await requireSessionUser();

  return toActionResult(async () => {
    await getStoreService().disconnectSteam(user.id);
    return getStoreService().getStoresView(user.id);
  });
}

export async function dismissSyncNoticeAction(): Promise<ActionResult<StoresView>> {
  const user = await requireSessionUser();

  return toActionResult(() => getStoreService().dismissSyncNotice(user.id));
}

export async function leaveFamilyAction(): Promise<ActionResult<FamilyExitOutcome>> {
  const user = await requireSessionUser();

  return toActionResult(async () => {
    const exit = await getStoreService().leaveFamily(user.id);
    revalidatePath(LIBRARY_PATH);
    return { exit, view: await getStoreService().getStoresView(user.id) };
  });
}

export async function undoLeaveFamilyAction(copyIds: string[]): Promise<ActionResult<StoresView>> {
  const user = await requireSessionUser();

  return toActionResult(async () => {
    const view = await getStoreService().undoLeaveFamily(user.id, parseInput(copyIdsSchema, copyIds));
    revalidatePath(LIBRARY_PATH);
    return view;
  });
}

export async function markMissingLostAction(copyId: string, reason: LostReason, lostAt: string): Promise<ActionResult<StoresView>> {
  const user = await requireSessionUser();

  return toActionResult(async () => {
    const input = parseInput(markLostSchema, { copyId, reason, lostAt });
    await getCopyService().markLost(user.id, input.copyId, input.reason, input.lostAt);
    revalidatePath(LIBRARY_PATH);
    return getStoreService().getStoresView(user.id);
  });
}
