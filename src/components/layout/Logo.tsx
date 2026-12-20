import { TukitecaIcon } from "@/components/art/TukitecaIcon";
import { APP_NAME } from "@/shared/app-name";

import styles from "./Logo.module.css";

export function Logo() {
  return (
    <span className={styles.logo}>
      <span className={styles.mark}>
        <TukitecaIcon />
      </span>
      <span className={styles.name}>{APP_NAME}</span>
    </span>
  );
}
