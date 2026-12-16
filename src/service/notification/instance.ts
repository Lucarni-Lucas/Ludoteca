import { createEpicAdapter } from "@/adapter/epic/epic-adapter";
import { createWebPushAdapter, type WebPushAdapter } from "@/adapter/web-push/web-push-adapter";
import { findWebPushEnv, getEpicEnv } from "@/config/env";
import { noticeTexts } from "@/i18n/notice-texts";
import { getDatabase } from "@/persistence/db";
import { createUserSettingsRepository } from "@/persistence/repository/account/user-settings-repository";
import { createGameRepository } from "@/persistence/repository/game/game-repository";
import { createNotificationLogRepository } from "@/persistence/repository/notification/notification-log-repository";
import { createPushSubscriptionRepository } from "@/persistence/repository/notification/push-subscription-repository";
import { createSubscriptionRepository } from "@/persistence/repository/subscription/subscription-repository";
import { getIgdbAdapter } from "@/service/game/instance";
import { createEpicFreeService } from "@/service/notification/epic-free-service";
import { createNoticeService, type NoticeService } from "@/service/notification/notice-service";
import { createPushService, type PushService } from "@/service/notification/push-service";
import { getSubscriptionService } from "@/service/subscription/instance";
import { clock } from "@/shared/clock";

let webPushAdapter: WebPushAdapter | undefined;
let pushService: PushService | undefined;
let noticeService: NoticeService | undefined;

function getWebPushAdapter(): WebPushAdapter {
  webPushAdapter ??= createWebPushAdapter({ getEnv: findWebPushEnv });
  return webPushAdapter;
}

/** Ajustes › Avisos: los dispositivos y la notificación de prueba. */
export function getPushService(): PushService {
  pushService ??= createPushService({
    devices: createPushSubscriptionRepository(getDatabase()),
    push: getWebPushAdapter(),
    testPayload: (locale) => noticeTexts(locale).test(),
  });
  return pushService;
}

/** Los dos crons de avisos (`09` design.md §11). */
export function getNoticeService(): NoticeService {
  if (!noticeService) {
    const db = getDatabase();

    noticeService = createNoticeService({
      subscriptions: getSubscriptionService(),
      subscriptionRepo: createSubscriptionRepository(db),
      devices: createPushSubscriptionRepository(db),
      log: createNotificationLogRepository(db),
      settingsRepo: createUserSettingsRepository(db),
      library: createGameRepository(db),
      epicFree: createEpicFreeService({ epic: createEpicAdapter({ getEnv: getEpicEnv }), igdb: getIgdbAdapter(), clock }),
      push: getWebPushAdapter(),
      texts: noticeTexts,
      clock,
    });
  }

  return noticeService;
}
