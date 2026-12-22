import Link from "next/link";
import { useTranslations } from "next-intl";

import controls from "@/components/ui/controls.module.css";
import { iconSize } from "@/components/ui/icon-size";
import type { MissingCopy, SteamCardView, SyncNotices } from "@/model/store/steam-sync";
import type { SteamSyncFailure } from "@/model/store/store-connection";
import type { StoreCard } from "@/model/store/stores-overview";

import { useStoreText } from "./store-text";
import styles from "./SteamTile.module.css";
import { StoreTile } from "./StoreTile";

type SteamTileProps = Readonly<{
  card: StoreCard;
  view: SteamCardView;
  syncing: boolean;
  busy: boolean;
  importHref: string;
  onSync: () => void;
  onDisconnect: () => void;
  onDismiss: () => void;
  onMarkLost: (copy: MissingCopy) => void;
}>;

function SyncIcon() {
  return (
    <svg {...iconSize(16)} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 11a8 8 0 0 0-14.9-3.9L4 8" />
      <path d="M4 4v4h4" />
      <path d="M4 13a8 8 0 0 0 14.9 3.9L20 16" />
      <path d="M20 20v-4h-4" />
    </svg>
  );
}

/** El texto de la falla; el perfil privado dice cómo arreglarlo, como en Importar. */
export function useFailureText() {
  const t = useTranslations();
  return (failure: SteamSyncFailure) => (failure === "private" ? t("errors.STEAM_GAMES_PRIVATE") : t("stores.steam.failure.unavailable"));
}

/** «Sumamos 1 juego nuevo de Steam: Celeste», y en otra línea las copias sumadas a juegos que ya estaban. */
export function useNoticeLines() {
  const t = useTranslations("stores.steam");
  const text = useStoreText();

  return (notices: SyncNotices): readonly string[] => [
    ...(notices.newGames.length > 0 ? [t("newGames", { count: notices.newGames.length, titles: text.titles(notices.newGames) })] : []),
    ...(notices.newCopies.length > 0 ? [t("newCopies", { count: notices.newCopies.length, titles: text.titles(notices.newCopies) })] : []),
  ];
}

export function SteamTile({ card, view, syncing, busy, importHref, onSync, onDisconnect, onDismiss, onMarkLost }: SteamTileProps) {
  const t = useTranslations("stores");
  const text = useStoreText();
  const failureText = useFailureText();
  const noticeLines = useNoticeLines()(view.notices);

  const actions = (
    <button type="button" className={`${controls.secondary} ${styles.sync}`} disabled={busy} onClick={onSync}>
      <SyncIcon />
      <span className={styles.wideOnly}>{syncing ? t("actions.syncing") : t("actions.sync")}</span>
      <span className={`${styles.narrowOnly} ${controls.visuallyHidden}`}>{t("actions.syncStore", { store: card.store.name })}</span>
    </button>
  );

  return (
    <StoreTile card={card} when={text.when(card, view.lastSynced)} actions={actions}>
      {/* En el celu baja a su renglón para no apretar el detalle; en PC queda debajo de «Sincronizar ahora». */}
      <button type="button" className={`${controls.ghost} ${styles.disconnect}`} disabled={busy} onClick={onDisconnect}>
        {t("actions.disconnect")}
      </button>

      {view.failure ? <p className={styles.failure}>{failureText(view.failure)}</p> : null}

      {view.pendingImport ? (
        <p className={styles.note}>
          {t("steam.noInitialLoad")}{" "}
          <Link href={importHref} className={styles.link}>
            {t("steam.goToImport")}
          </Link>
        </p>
      ) : null}

      {noticeLines.length > 0 ? (
        <div className={styles.notice}>
          {noticeLines.map((line) => (
            <p key={line} className={styles.noticeText}>
              {line}
            </p>
          ))}
          <button type="button" className={controls.ghost} disabled={busy} onClick={onDismiss}>
            {t("steam.dismiss")}
          </button>
        </div>
      ) : null}

      {view.missing.length > 0 ? (
        <ul className={styles.missing}>
          {view.missing.map((copy) => (
            <li key={copy.copyId} className={styles.missingItem}>
              <span>{t("steam.missing", { title: copy.title })}</span>
              <button type="button" className={controls.secondary} disabled={busy} onClick={() => onMarkLost(copy)}>
                {t("steam.markLost")}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </StoreTile>
  );
}
