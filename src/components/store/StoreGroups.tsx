import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import controls from "@/components/ui/controls.module.css";
import { iconSize } from "@/components/ui/icon-size";
import type { ReimportSource, StoreCard, StoresOverview } from "@/model/store/stores-overview";

import { useStoreText } from "./store-text";
import styles from "./StoreGroups.module.css";
import { StoreTile } from "./StoreTile";

export type StoreHrefs = Readonly<{
  add: string;
  reimport: (source: ReimportSource) => string;
  subscriptions: string;
}>;

type StoreGroupsProps = Readonly<{
  overview: StoresOverview;
  /** La tarjeta de Steam conectada, que tiene sus propias acciones y avisos. */
  steamTile: ReactNode;
  hrefs: StoreHrefs;
}>;

function LoadedAction({ card, hrefs }: Readonly<{ card: StoreCard; hrefs: StoreHrefs }>) {
  const t = useTranslations("stores.actions");
  const reimport = card.action === "reimport";

  return (
    <Link href={reimport ? hrefs.reimport(card.reimportSource) : hrefs.add} className={controls.secondary}>
      <span className={styles.wideOnly}>{reimport ? t("reimport") : t("add")}</span>
      <span className={styles.narrowOnly}>{reimport ? t("reimportShort") : t("addShort")}</span>
    </Link>
  );
}

function Group({ id, title, children }: Readonly<{ id: string; title: string; children: ReactNode }>) {
  return (
    <section className={styles.group} aria-labelledby={id}>
      <h2 id={id} className={styles.title}>
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Los tres grupos de Tiendas (spec «Tiendas agrupadas por cómo se cargan»); un grupo vacío no se muestra. */
export function StoreGroups({ overview, steamTile, hrefs }: StoreGroupsProps) {
  const t = useTranslations("stores");
  const text = useStoreText();

  return (
    <>
      {overview.synced.length > 0 ? (
        <Group id="stores-synced" title={t("groups.synced")}>
          <div className={styles.grid}>{steamTile}</div>
        </Group>
      ) : null}

      {overview.loaded.length > 0 ? (
        <Group id="stores-loaded" title={t("groups.loaded")}>
          <div className={styles.grid}>
            {overview.loaded.map((card) => (
              <StoreTile key={card.store.id} card={card} when={text.when(card)} actions={<LoadedAction card={card} hrefs={hrefs} />} />
            ))}
          </div>
        </Group>
      ) : null}

      <Group id="stores-not-connected" title={t("groups.notConnected")}>
        {overview.notConnected.length > 0 ? (
          <ul className={styles.chips}>
            {overview.notConnected.map((store) => (
              <li key={store.id} className={styles.chip}>
                {store.name}
              </li>
            ))}
          </ul>
        ) : null}
        <Link href={hrefs.subscriptions} className={styles.note}>
          <span>{t("subscriptionsNote")}</span>
          <svg {...iconSize(16)} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m9 6 6 6-6 6" />
          </svg>
        </Link>
      </Group>
    </>
  );
}
