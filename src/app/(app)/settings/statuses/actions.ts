"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { ValidationKey } from "@/i18n/messages";
import { MAX_REASON_NAME_LENGTH, type Reason } from "@/model/status/reason";
import { MAX_STATUS_NAME_LENGTH } from "@/model/status/status-edit";
import type { Status } from "@/model/status/status";
import { STATUS_GROUPS } from "@/model/status/status-group";
import { requireSessionUser } from "@/security/session";
import { getReasonService, getStatusSettingsService } from "@/service/status/instance";
import type { SettingsChange } from "@/service/status/status-settings-service";
import { type ActionResult, toActionResult } from "@/shared/action-result";
import { parseInput } from "@/shared/parse-input";

const STATUS_NAME: ValidationKey = "statusName";
const REASON_NAME: ValidationKey = "reasonName";

const idSchema = z.uuid();
const nameSchema = z
  .string({ error: STATUS_NAME })
  .trim()
  .min(1, { error: STATUS_NAME })
  .max(MAX_STATUS_NAME_LENGTH, { error: STATUS_NAME });
const directionSchema = z.enum(["up", "down"]);
const groupSchema = z.enum(STATUS_GROUPS);

/** Los estados se ven en la biblioteca, la ficha, agregar e importar: se refresca todo `(app)` (`07` design.md §2). */
async function runSettingsAction<T>(action: (userId: string) => Promise<T>): Promise<ActionResult<T>> {
  const user = await requireSessionUser();

  return toActionResult(async () => {
    const result = await action(user.id);

    revalidatePath("/", "layout");
    return result;
  });
}

export async function renameStatusAction(statusId: string, name: string): Promise<ActionResult<SettingsChange>> {
  return runSettingsAction((userId) =>
    getStatusSettingsService().rename(userId, parseInput(idSchema, statusId), parseInput(nameSchema, name)),
  );
}

export async function restoreStatusNameAction(statusId: string): Promise<ActionResult<SettingsChange>> {
  return runSettingsAction((userId) => getStatusSettingsService().restoreName(userId, parseInput(idSchema, statusId)));
}

export async function moveStatusAction(statusId: string, direction: string): Promise<ActionResult<SettingsChange>> {
  return runSettingsAction((userId) =>
    getStatusSettingsService().move(userId, parseInput(idSchema, statusId), parseInput(directionSchema, direction)),
  );
}

export async function setStatusActiveAction(statusId: string, active: boolean): Promise<ActionResult<void>> {
  return runSettingsAction((userId) =>
    getStatusSettingsService().setActive(userId, parseInput(idSchema, statusId), parseInput(z.boolean(), active)),
  );
}

export async function createStatusAction(group: string, name: string): Promise<ActionResult<Status>> {
  return runSettingsAction((userId) =>
    getStatusSettingsService().create(userId, parseInput(groupSchema, group), parseInput(nameSchema, name)),
  );
}

/** Con juegos, `targetId` es el estado al que pasan; sin juegos va vacío (`07` design.md §6). */
export async function removeStatusAction(statusId: string, targetId: string | null = null): Promise<ActionResult<void>> {
  const result = await runSettingsAction((userId) =>
    getStatusSettingsService().remove(userId, parseInput(idSchema, statusId), parseInput(idSchema.nullable(), targetId)),
  );

  // Si entró un juego al estado después de abrir la ventana, la pantalla trae la cantidad nueva y pregunta a dónde va.
  if (!result.ok) {
    revalidatePath("/", "layout");
  }

  return result;
}

const reasonNameSchema = z
  .string({ error: REASON_NAME })
  .trim()
  .min(1, { error: REASON_NAME })
  .max(MAX_REASON_NAME_LENGTH, { error: REASON_NAME });

export async function addReasonAction(name: string): Promise<ActionResult<Reason>> {
  return runSettingsAction((userId) => getReasonService().add(userId, parseInput(reasonNameSchema, name)));
}

export async function renameReasonAction(reasonId: string, name: string): Promise<ActionResult<boolean>> {
  return runSettingsAction((userId) =>
    getReasonService().rename(userId, parseInput(idSchema, reasonId), parseInput(reasonNameSchema, name)),
  );
}

export async function removeReasonAction(reasonId: string): Promise<ActionResult<void>> {
  return runSettingsAction((userId) => getReasonService().remove(userId, parseInput(idSchema, reasonId)));
}
