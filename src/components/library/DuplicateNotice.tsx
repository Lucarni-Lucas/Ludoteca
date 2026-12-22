"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { useCheckText } from "@/components/check/check-text";
import { GameCover } from "@/components/game/GameCover";
import controls from "@/components/ui/controls.module.css";
import { AlertIcon } from "@/components/ui/icons";
import { Modal } from "@/components/ui/Modal";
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

function Alert() {
  return (
    <span className={styles.icon}>
      <AlertIcon size={ALERT_ICON_SIZE} />
    </span>
  );
}

function DuplicateItem({
  game,
  pending,
  onStop,
}: Readonly<{ game: DuplicateGame; pending: boolean; onStop: () => void }>) {
  const t = useTranslations("library.duplicates");
  const text = useCheckText();

  return (
    <li className={styles.item}>
      <span className={styles.cover}>
        <GameCover title={game.title} coverUrl={game.coverUrl ?? null} variant="small" />
      </span>
      <div className={styles.details}>
        <p className={styles.gameTitle}>{game.title}</p>
        <ul className={styles.copies} aria-label={t("copies", { title: game.title })}>
          {game.copies.map((copy) => (
            <li key={copy.id}>
              {copy.storeName} · {text.copyDetail(copy)}
            </li>
          ))}
        </ul>
      </div>
      <div className={styles.actions}>
        <Link href={`/games/${game.id}`} className={styles.view} aria-label={t("viewLabel", { title: game.title })}>
          {t("view")}
        </Link>
        <button
          type="button"
          className={styles.stop}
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

/** Aparte, para que al resolver el último se vaya también lo que recuerda: si mañana hay otro, la lista no se abre sola. */
function Notice({ duplicates, pending, errorMessage, onStop, disabled = false }: DuplicateNoticeProps) {
  const t = useTranslations("library.duplicates");
  const [open, setOpen] = useState(false);
  const count = duplicates.length;
  const error = errorMessage ? <p className={controls.error}>{errorMessage}</p> : null;

  return (
    <section className={styles.notice} aria-label={t("label")}>
      <Alert />
      <p className={styles.summary}>
        <span className={styles.long}>{t("summary", { count })}</span>
        <span className={styles.short}>{t("short", { count })}</span>
      </p>
      <button type="button" className={styles.show} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {t("showList")}
      </button>

      <Modal
        open={open}
        onOpenChange={setOpen}
        title={t("label")}
        icon={<Alert />}
        sheet="content"
        footer={
          <button
            type="button"
            className={styles.stopAll}
            disabled={disabled || pending}
            onClick={() => onStop(duplicates)}
          >
            {t("stopAll")}
          </button>
        }
      >
        <div>
          <p className={styles.hint}>{t("hint")}</p>
          <ul className={styles.list}>
            {duplicates.map((game) => (
              <DuplicateItem key={game.id} game={game} pending={disabled || pending} onStop={() => onStop([game])} />
            ))}
          </ul>
          {error}
        </div>
      </Modal>
    </section>
  );
}

/** Un solo aviso para todos los repetidos (`10b1` design.md §8); sin repetidos no se muestra. */
export function DuplicateNotice(props: DuplicateNoticeProps) {
  return props.duplicates.length > 0 ? <Notice {...props} /> : null;
}
