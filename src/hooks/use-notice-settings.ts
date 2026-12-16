"use client";

import { useState } from "react";

import { saveNoticeDaysAction, saveNoticeToggleAction } from "@/app/(app)/settings/notices/actions";
import type { NoticeDayField, NoticeSettings, NoticeToggle } from "@/model/account/settings";
import type { NoticeSettingsChange } from "@/service/account/settings-service";

export type NoticeSettingsOutcome = Readonly<{ kind: "saved"; change: NoticeSettingsChange }> | Readonly<{ kind: "error"; message: string }>;

/** Los días y los interruptores de Ajustes › Avisos (`09` design.md §13). La pantalla elige qué decir. */
export function useNoticeSettings(initial: NoticeSettings) {
  const [settings, setSettings] = useState(initial);
  const [pending, setPending] = useState(false);

  return {
    settings,
    pending,

    async saveDays(field: NoticeDayField, days: string): Promise<NoticeSettingsOutcome> {
      setPending(true);
      const result = await saveNoticeDaysAction(field, days);
      setPending(false);

      if (!result.ok) {
        return { kind: "error", message: result.error.message };
      }

      setSettings(result.data.settings);
      return { kind: "saved", change: result.data.change };
    },

    /** Se ve prendido al instante; si no se pudo guardar, vuelve a como estaba. */
    async toggle(toggle: NoticeToggle, on: boolean): Promise<NoticeSettingsOutcome> {
      const before = settings;
      setSettings({ ...settings, [toggle]: on });
      setPending(true);
      const result = await saveNoticeToggleAction(toggle, on);
      setPending(false);

      if (!result.ok) {
        setSettings(before);
        return { kind: "error", message: result.error.message };
      }

      setSettings(result.data.settings);
      return { kind: "saved", change: result.data.change };
    },
  };
}
