import type { Locale } from "@/model/account/locale";
import type { SubscriptionNotice } from "@/model/notification/due-notices";
import type { EpicFreeNotice } from "@/model/notification/epic-free";
import type { PushPayload } from "@/model/notification/push";

/** Lo que el servicio necesita de los catálogos: el armado vive en `i18n/notice-texts.ts`, que se pasa al crearlo. */
export type NoticeTextsFor = (locale: Locale) => Readonly<{
  subscription(notice: SubscriptionNotice): PushPayload;
  epicFree(notice: EpicFreeNotice): PushPayload;
  test(): PushPayload;
}>;
