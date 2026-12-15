"use server";

import { getRequestLocale } from "@/i18n/locale";
import type { NoticeDayField, NoticeSettings, NoticeToggle } from "@/model/account/settings";
import type { PushDevice } from "@/model/notification/push";
import { requireSessionUser } from "@/security/session";
import { getNoticeSettingsService } from "@/service/account/instance";
import type { NoticeSettingsChange } from "@/service/account/settings-service";
import { getPushService } from "@/service/notification/instance";
import type { PushStatus } from "@/service/notification/push-service";
import { type ActionResult, toActionResult } from "@/shared/action-result";
import { parseInput } from "@/shared/parse-input";

import { endpointSchema, noticeDaysSchema, noticeToggleSchema, pushDeviceSchema } from "./notice-schemas";

export type NoticeSettingsOutcome = Readonly<{ change: NoticeSettingsChange; settings: NoticeSettings }>;

/** «Recibir avisos en este dispositivo», y también al abrir Ajustes › Avisos, por si el navegador renovó las claves. */
export async function savePushDeviceAction(device: PushDevice): Promise<ActionResult<PushStatus>> {
  const user = await requireSessionUser();

  return toActionResult(async () => {
    await getPushService().saveDevice(user.id, parseInput(pushDeviceSchema, device));
    return getPushService().getStatus(user.id);
  });
}

export async function removePushDeviceAction(endpoint: string): Promise<ActionResult<PushStatus>> {
  const user = await requireSessionUser();

  return toActionResult(async () => {
    await getPushService().removeDevice(user.id, parseInput(endpointSchema, endpoint));
    return getPushService().getStatus(user.id);
  });
}

export async function sendTestNotificationAction(endpoint: string): Promise<ActionResult<void>> {
  const user = await requireSessionUser();

  return toActionResult(async () => {
    await getPushService().sendTest(user.id, parseInput(endpointSchema, endpoint), await getRequestLocale());
  });
}

export async function saveNoticeDaysAction(field: NoticeDayField, days: string): Promise<ActionResult<NoticeSettingsOutcome>> {
  const user = await requireSessionUser();

  return toActionResult(async () => {
    const input = parseInput(noticeDaysSchema, { field, days });
    const service = getNoticeSettingsService();
    const change = await service.setNoticeDays(user.id, input.field, input.days);
    return { change, settings: await service.getNoticeSettings(user.id) };
  });
}

export async function saveNoticeToggleAction(toggle: NoticeToggle, on: boolean): Promise<ActionResult<NoticeSettingsOutcome>> {
  const user = await requireSessionUser();

  return toActionResult(async () => {
    const input = parseInput(noticeToggleSchema, { toggle, on });
    const service = getNoticeSettingsService();
    const change = await service.setNoticeToggle(user.id, input.toggle, input.on);
    return { change, settings: await service.getNoticeSettings(user.id) };
  });
}
