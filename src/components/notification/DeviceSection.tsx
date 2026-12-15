"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";

import controls from "@/components/ui/controls.module.css";
import type { PushOption } from "@/model/device/push-option";

import styles from "./NoticeSettings.module.css";

type DeviceSectionProps = Readonly<{
  /** `null` mientras no se leyó el navegador. */
  option: PushOption | null;
  busy: boolean;
  installHref: string;
  onActivate: () => void;
  onDeactivate: () => void;
  onTest: () => void;
}>;

/** «Este dispositivo»: qué se puede hacer acá, y si no, por qué y qué hacer (spec «Notificaciones en cada dispositivo»). */
export function DeviceSection({ option, busy, installHref, onActivate, onDeactivate, onTest }: DeviceSectionProps) {
  const t = useTranslations("noticeSettings.device");

  function body() {
    if (option === null) {
      return null;
    }

    if (option === "off") {
      return (
        <button type="button" className={controls.primary} disabled={busy} onClick={onActivate}>
          {t("activate")}
        </button>
      );
    }

    if (option === "on") {
      return (
        <>
          <p className={styles.text}>{t("on")}</p>
          <div className={styles.actions}>
            <button type="button" className={controls.secondary} disabled={busy} onClick={onTest}>
              {t("test")}
            </button>
            <button type="button" className={controls.ghost} disabled={busy} onClick={onDeactivate}>
              {t("deactivate")}
            </button>
          </div>
        </>
      );
    }

    return (
      <>
        <p className={styles.text}>{t(option)}</p>
        {option === "iosInstall" ? (
          <Link className={controls.secondary} href={installHref}>
            {t("installLink")}
          </Link>
        ) : null}
      </>
    );
  }

  return (
    <section className={styles.section} aria-labelledby="device-title">
      <h3 id="device-title" className={styles.sectionTitle}>
        {t("title")}
      </h3>
      {body()}
    </section>
  );
}
