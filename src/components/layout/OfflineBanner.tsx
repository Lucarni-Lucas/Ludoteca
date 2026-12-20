import { useTranslations } from "next-intl";

import type { DataAge } from "@/model/device/data-age";
import type { OfflineMode } from "@/model/device/offline-screen";

import { WarningIcon } from "./icons";
import styles from "./OfflineBanner.module.css";

type OfflineBannerProps = Readonly<{
  mode: OfflineMode;
  /** `null` si no hay copia en el dispositivo. */
  age: DataAge | null;
}>;

function useAgeText(age: DataAge | null): string | null {
  const t = useTranslations("offline.age");

  if (age === null) {
    return null;
  }

  return age.unit === "moment" ? t("moment") : t(age.unit, { count: age.count });
}

/**
 * Fijo arriba de todo mientras se ve la copia (`08` design.md §8). Dice desde cuándo son los datos y por qué
 * no se puede guardar; en una página lenta no dice «Sin conexión», porque la hay.
 */
export function OfflineBanner({ mode, age }: OfflineBannerProps) {
  const t = useTranslations("offline.banner");
  const ageText = useAgeText(age);
  const message = ageText === null ? t(mode) : t(`${mode}WithAge`, { age: ageText });

  return (
    <p role="status" className={styles.banner}>
      <span className={styles.icon}>
        <WarningIcon />
      </span>
      <span>{message}</span>
    </p>
  );
}
