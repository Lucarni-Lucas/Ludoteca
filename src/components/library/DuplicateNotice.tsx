import Link from "next/link";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";

import { useCheckText } from "@/components/check/check-text";
import controls from "@/components/ui/controls.module.css";
import { AlertIcon } from "@/components/ui/icons";
import type { DuplicateGame } from "@/model/copy/duplicate";

import styles from "./DuplicateNotice.module.css";

const ALERT_ICON_SIZE = 20;

type DuplicateNoticeProps = Readonly<{
  duplicates: readonly DuplicateGame[];
  pending: boolean;
  errorMessage: string | null;
  onStop: (games: readonly DuplicateGame[]) => void;
  /** Sin conexión: la lista se ve, pero «No avisar más» no anda. */
  disabled?: boolean;
}>;

function DuplicateItem({
  game,
  pending,
  onStop,
}: Readonly<{ game: DuplicateGame; pending: boolean; onStop: () => void }>) {
  const t = useTranslations("library.duplicates");
  const text = useCheckText();

  return (
    <li className={styles.item}>
      <p className={styles.gameTitle}>{game.title}</p>
      <ul className={styles.copies} aria-label={t("copies", { title: game.title })}>
        {game.copies.map((copy) => (
          <li key={copy.id} className={styles.copy}>
            {copy.storeName} · {text.copyDetail(copy)}
          </li>
        ))}
      </ul>
      <div className={styles.actions}>
        <Link href={`/games/${game.id}`} className={`${controls.secondary} ${styles.action}`} aria-label={t("viewLabel", { title: game.title })}>
          {t("view")}
        </Link>
        <button
          type="button"
          className={`${controls.ghost} ${styles.action}`}
          disabled={pending}
          aria-label={t("stopLabel", { title: game.title })}
          onClick={onStop}
        >
          {t("stop")}
        </button>
      </div>
    </li>
  );
}

/** Un solo aviso plegado para todos los repetidos (`06` design.md §10); sin repetidos no se muestra. */
export function DuplicateNotice({ duplicates, pending, errorMessage, onStop, disabled = false }: DuplicateNoticeProps) {
  const t = useTranslations("library.duplicates");
  const [expanded, setExpanded] = useState(false);
  const listId = useId();

  if (duplicates.length === 0) {
    return null;
  }

  return (
    <section className={styles.notice} aria-label={t("label")}>
      <div className={styles.summary}>
        <span className={styles.icon}>
          <AlertIcon size={ALERT_ICON_SIZE} />
        </span>
        <p className={styles.summaryText}>{t("summary", { count: duplicates.length })}</p>
        <button
          type="button"
          className={`${controls.secondary} ${styles.toggle}`}
          aria-expanded={expanded}
          aria-controls={listId}
          onClick={() => setExpanded((current) => !current)}
        >
          {expanded ? t("hideList") : t("showList")}
        </button>
      </div>

      {expanded ? (
        <div id={listId} className={styles.details}>
          <ul className={styles.list}>
            {duplicates.map((game) => (
              <DuplicateItem key={game.id} game={game} pending={disabled || pending} onStop={() => onStop([game])} />
            ))}
          </ul>
          <button
            type="button"
            className={`${controls.secondary} ${styles.stopAll}`}
            disabled={disabled || pending}
            onClick={() => onStop(duplicates)}
          >
            {t("stopAll")}
          </button>
        </div>
      ) : null}

      {errorMessage ? <p className={controls.error}>{errorMessage}</p> : null}
    </section>
  );
}
