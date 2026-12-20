import type { ReactNode } from "react";

import { SettingsAvatar } from "./SettingsAvatar";
import styles from "./PageHeader.module.css";

export type PageHeaderProps = Readonly<{
  title: string;
  avatarInitial: string;
  settingsActive?: boolean;
  actions?: ReactNode;
}>;

export function PageHeader({ title, avatarInitial, settingsActive, actions }: PageHeaderProps) {
  return (
    <div className={styles.header}>
      <h1 className={styles.title}>{title}</h1>
      <div className={styles.aside}>
        {actions}
        <SettingsAvatar initial={avatarInitial} current={settingsActive} className={styles.narrowOnly} />
      </div>
    </div>
  );
}
