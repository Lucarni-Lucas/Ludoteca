import { createTranslator } from "next-intl";

import type { Locale } from "@/model/account/locale";
import { dateParts } from "@/model/game/date-format";
import { formatMoney } from "@/model/game/price-seen";
import type { SubscriptionNotice } from "@/model/notification/due-notices";
import type { EpicFreeNotice } from "@/model/notification/epic-free";
import { sentKey } from "@/model/notification/notice";
import type { PushPayload } from "@/model/notification/push";
import { weekdayOf } from "@/shared/calendar-day";

import { MESSAGES } from "./messages";

const SUBSCRIPTIONS_PATH = "/subscriptions";
const NOTICE_SETTINGS_PATH = "/settings/notices";
const TEST_TAG = "test";

type Month = `${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12}`;
type Weekday = `${0 | 1 | 2 | 3 | 4 | 5 | 6}`;

/** Los textos de las notificaciones en el idioma del usuario: a la hora del cron no hay navegador (`09` design.md §8). */
export type NoticeTexts = Readonly<{
  subscription(notice: SubscriptionNotice): PushPayload;
  epicFree(notice: EpicFreeNotice): PushPayload;
  test(): PushPayload;
}>;

/** Sin `Intl`, como el resto de las fechas y los precios de la app: el mismo texto en el servidor y en el navegador. */
export function noticeTexts(locale: Locale): NoticeTexts {
  const t = createTranslator({ locale, messages: MESSAGES[locale] });

  function monthName(month: number): string {
    return t(`dates.months.${String(month) as Month}`);
  }

  function dayMonth(date: string): string {
    const { month, day } = dateParts(date);
    return t("dates.dayMonth", { day, month: monthName(month) });
  }

  function weekdayDayMonth(date: string): string {
    const { month, day } = dateParts(date);
    const weekday = t(`dates.weekdays.${String(weekdayOf(date)) as Weekday}`);
    return t("dates.weekdayDayMonth", { weekday, day, month: monthName(month) });
  }

  function chargeTitle(notice: Extract<SubscriptionNotice, { kind: "charge" }>): string {
    if (notice.price === null) {
      return t("notices.charge.withoutPrice", { name: notice.name, days: notice.daysLeft });
    }

    const price = formatMoney(notice.price, notice.currency, t("game.buy.decimalSeparator"));
    return t("notices.charge.withPrice", { name: notice.name, price, days: notice.daysLeft });
  }

  return {
    subscription(notice) {
      const tag = sentKey(notice.kind, notice.key);

      if (notice.kind === "charge") {
        return { title: chargeTitle(notice), body: t("notices.charge.body", { date: dayMonth(notice.date) }), url: SUBSCRIPTIONS_PATH, tag };
      }

      return {
        title: t("notices.expiry.title", { name: notice.name, days: notice.daysLeft }),
        body: t("notices.expiry.body", { date: dayMonth(notice.date) }),
        url: SUBSCRIPTIONS_PATH,
        tag,
      };
    },

    epicFree(notice) {
      return {
        title: t("notices.epicFree.title", { title: notice.title, date: weekdayDayMonth(notice.lastDay) }),
        body: t("notices.epicFree.body"),
        url: notice.storeUrl,
        tag: sentKey(notice.kind, notice.key),
      };
    },

    test() {
      return { title: t("notices.test.title"), body: t("notices.test.body"), url: NOTICE_SETTINGS_PATH, tag: TEST_TAG };
    },
  };
}
