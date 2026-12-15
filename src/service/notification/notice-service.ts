import type { Locale } from "@/model/account/locale";
import { DEFAULT_NOTICE_SETTINGS, type NoticeSettings } from "@/model/account/settings";
import type { LibraryGame } from "@/model/game/library-game";
import { dueSubscriptionNotices } from "@/model/notification/due-notices";
import { epicFreeNotices, type ResolvedEpicFreeGame } from "@/model/notification/epic-free";
import { NOTICE_FALLBACK_LOCALE, type NoticeKind } from "@/model/notification/notice";
import type { PushDevice, PushPayload } from "@/model/notification/push";
import type { Subscription } from "@/model/subscription/subscription";
import type { Clock } from "@/shared/clock";
import { logger } from "@/shared/logger";

import type { NoticeTextsFor } from "./notice-texts";
import { isPushGone } from "./push-service";

type UserNoticeSettings = Readonly<{ notices: NoticeSettings; locale: Locale | null }>;

type NoticeServiceDependencies = Readonly<{
  subscriptions: Readonly<{ settleAll(): Promise<number> }>;
  subscriptionRepo: Readonly<{ listByUser(userId: string): Promise<readonly Subscription[]> }>;
  devices: Readonly<{
    listUsersWithDevices(): Promise<readonly string[]>;
    listByUser(userId: string): Promise<readonly PushDevice[]>;
    remove(userId: string, endpoint: string): Promise<boolean>;
  }>;
  log: Readonly<{
    listSentKeys(userId: string): Promise<ReadonlySet<string>>;
    claim(userId: string, kind: NoticeKind, key: string): Promise<boolean>;
  }>;
  settingsRepo: Readonly<{ listNoticeSettings(userIds: readonly string[]): Promise<ReadonlyMap<string, UserNoticeSettings>> }>;
  library: Readonly<{ listLibrary(userId: string): Promise<readonly LibraryGame[]> }>;
  epicFree: Readonly<{ resolveFreeGames(): Promise<readonly ResolvedEpicFreeGame[]> }>;
  push: Readonly<{ isConfigured(): boolean; send(device: PushDevice, payload: PushPayload): Promise<void> }>;
  texts: NoticeTextsFor;
  clock: Clock;
}>;

/** Lo que responde cada cron: cantidades, sin datos de nadie (`09` design.md §11). */
export type NoticeRunSummary = Readonly<{ users: number; sent: number; failed: number }>;

export type NoticeService = Readonly<{
  /** El cron de las 10: pone al día las suscripciones y avisa cobros y vencimientos. */
  runSubscriptions(): Promise<NoticeRunSummary>;
  /** El cron de las 14: avisa los juegos deseados que están gratis en Epic. */
  runEpicFree(): Promise<NoticeRunSummary>;
}>;

/** Un aviso listo para mandar: su tipo y clave, para anotarlo, y lo que se ve. */
type OutgoingNotice = Readonly<{ kind: NoticeKind; key: string; payload: PushPayload }>;

type Tally = { users: number; sent: number; failed: number };

const NOTHING: NoticeRunSummary = { users: 0, sent: 0, failed: 0 };

function codeOf(error: unknown): string {
  return error instanceof Error && "code" in error ? String(error.code) : "desconocido";
}

export function createNoticeService({
  subscriptions,
  subscriptionRepo,
  devices,
  log,
  settingsRepo,
  library,
  epicFree,
  push,
  texts,
  clock,
}: NoticeServiceDependencies): NoticeService {
  /** A todos los dispositivos del usuario; los que el servicio da por inexistentes (410) se borran. */
  async function deliver(userId: string, targets: readonly PushDevice[], payload: PushPayload, tally: Tally): Promise<void> {
    for (const device of targets) {
      try {
        await push.send(device, payload);
      } catch (error) {
        tally.failed += 1;

        if (isPushGone(error)) {
          await devices.remove(userId, device.endpoint);
        } else {
          logger.warn("No llegó un aviso a un dispositivo", { code: codeOf(error) });
        }
      }
    }
  }

  /** Primero se anota y después se manda: si otra corrida ya lo anotó, no sale de nuevo (`09` design.md §8). */
  async function sendAll(userId: string, notices: readonly OutgoingNotice[], tally: Tally): Promise<void> {
    if (notices.length === 0) {
      return;
    }

    const targets = await devices.listByUser(userId);

    for (const notice of notices) {
      if (await log.claim(userId, notice.kind, notice.key)) {
        tally.sent += 1;
        await deliver(userId, targets, notice.payload, tally);
      }
    }
  }

  /** Recorre a los usuarios con dispositivos; la falla de uno no corta a los demás. */
  async function forEachUser(
    noticesOf: (userId: string, settings: UserNoticeSettings, sent: ReadonlySet<string>) => Promise<readonly OutgoingNotice[]>,
  ): Promise<NoticeRunSummary> {
    const userIds = await devices.listUsersWithDevices();
    const settings = await settingsRepo.listNoticeSettings(userIds);
    const tally: Tally = { users: 0, sent: 0, failed: 0 };

    for (const userId of userIds) {
      tally.users += 1;

      try {
        const own = settings.get(userId) ?? { notices: DEFAULT_NOTICE_SETTINGS, locale: null };
        await sendAll(userId, await noticesOf(userId, own, await log.listSentKeys(userId)), tally);
      } catch (error) {
        tally.failed += 1;
        logger.error("Fallaron los avisos de un usuario", { code: codeOf(error) });
      }
    }

    return tally;
  }

  function localeOf(settings: UserNoticeSettings): Locale {
    return settings.locale ?? NOTICE_FALLBACK_LOCALE;
  }

  return {
    async runSubscriptions() {
      await subscriptions.settleAll();

      if (!push.isConfigured()) {
        logger.warn("Faltan las claves VAPID: no se mandan avisos");
        return NOTHING;
      }

      const today = clock.today();

      return forEachUser(async (userId, settings, sent) => {
        const due = dueSubscriptionNotices(await subscriptionRepo.listByUser(userId), settings.notices, today, sent);
        const text = texts(localeOf(settings));
        return due.map((notice) => ({ kind: notice.kind, key: notice.key, payload: text.subscription(notice) }));
      });
    },

    async runEpicFree() {
      if (!push.isConfigured()) {
        logger.warn("Faltan las claves VAPID: no se mandan avisos");
        return NOTHING;
      }

      const freeGames = await epicFree.resolveFreeGames();

      if (freeGames.length === 0) {
        return NOTHING;
      }

      return forEachUser(async (userId, settings, sent) => {
        if (!settings.notices.notifyEpicFree) {
          return [];
        }

        const notices = epicFreeNotices(freeGames, await library.listLibrary(userId), settings.notices, sent);
        const text = texts(localeOf(settings));
        return notices.map((notice) => ({ kind: notice.kind, key: notice.key, payload: text.epicFree(notice) }));
      });
    },
  };
}
