"use client";

import { useTranslations } from "next-intl";

import { DeviceSection } from "@/components/notification/DeviceSection";
import { NoticeDaysSection } from "@/components/notification/NoticeDaysSection";
import styles from "@/components/notification/NoticeSettings.module.css";
import { NoticeTogglesSection } from "@/components/notification/NoticeTogglesSection";
import { Notice } from "@/components/ui/Notice";
import { Toast } from "@/components/ui/Toast";
import { type NoticeSettingsOutcome, useNoticeSettings } from "@/hooks/use-notice-settings";
import { type PushOutcome, usePushDevice } from "@/hooks/use-push-device";
import { useToast } from "@/hooks/use-toast";
import type { NoticeSettings } from "@/model/account/settings";

// La sección «Instalar la app» de `08` vive en Ajustes › Cuenta.
const INSTALL_HREF = "/settings/account";

type NoticesScreenProps = Readonly<{
  settings: NoticeSettings;
  /** `null` sin claves VAPID. */
  publicKey: string | null;
  deviceCount: number;
}>;

export function NoticesScreen({ settings, publicKey, deviceCount }: NoticesScreenProps) {
  const t = useTranslations("noticeSettings");
  const notices = useNoticeSettings(settings);
  const device = usePushDevice({ publicKey, deviceCount });
  const toast = useToast();

  /** `failed` es el texto de la acción para una falla sin texto propio: el servidor no mandó uno y no es del navegador. */
  function pushMessage(outcome: PushOutcome, failed: string): string {
    if (outcome.kind === "error") {
      return outcome.message ?? failed;
    }

    return t(outcome.kind === "denied" ? "device.deniedNow" : `device.${outcome.kind}`);
  }

  function savedMessage(outcome: NoticeSettingsOutcome, saved: string): string {
    if (outcome.kind === "error") {
      return outcome.message;
    }

    return outcome.change === "updated" ? saved : t("days.unchanged");
  }

  return (
    <div className={styles.screen}>
      <div>
        <h2 className={styles.title}>{t("title")}</h2>
        <p className={styles.intro}>{t("intro")}</p>
      </div>

      {device.deviceCount === 0 && publicKey ? <Notice message={t("noDevice")} /> : null}

      <DeviceSection
        option={device.option}
        busy={device.busy !== null}
        installHref={INSTALL_HREF}
        onActivate={() => void device.activate().then((outcome) => toast.show(pushMessage(outcome, t("device.failed"))))}
        onDeactivate={() => void device.deactivate().then((outcome) => toast.show(pushMessage(outcome, t("device.deactivateFailed"))))}
        onTest={() => void device.sendTest().then((outcome) => toast.show(pushMessage(outcome, t("device.testFailed"))))}
      />

      <NoticeDaysSection
        settings={notices.settings}
        onSave={(field, days) => void notices.saveDays(field, days).then((outcome) => toast.show(savedMessage(outcome, t("days.saved"))))}
      />

      <NoticeTogglesSection
        settings={notices.settings}
        pending={notices.pending}
        onToggle={(toggle, on) =>
          void notices.toggle(toggle, on).then((outcome) => toast.show(savedMessage(outcome, on ? t("toggles.on") : t("toggles.off"))))
        }
      />

      <Toast message={toast.message} onExpire={toast.clear} />
    </div>
  );
}
