"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import type { FamilySummary } from "@/model/copy/family";

import styles from "./FamilyPanel.module.css";
import { useStoreText } from "./store-text";

type FamilyPanelProps = Readonly<{
  family: FamilySummary;
  /** Los juegos de la salida que se acaba de hacer: mientras está, se ofrece «Deshacer». */
  leftTitles: readonly string[] | null;
  pending: boolean;
  errorMessage: string | null;
  onLeave: () => Promise<boolean>;
  onUndo: () => void;
}>;

/** El panel de la familia de Steam (spec «Panel de la familia», «Salir de la familia» y «Deshacer la salida»). */
export function FamilyPanel({ family, leftTitles, pending, errorMessage, onLeave, onUndo }: FamilyPanelProps) {
  const t = useTranslations("stores");
  const text = useStoreText();
  const [confirming, setConfirming] = useState(false);

  async function leave() {
    if (await onLeave()) {
      setConfirming(false);
    }
  }

  return (
    <section className={styles.section} aria-labelledby="stores-family">
      <h2 id="stores-family" className={styles.title}>
        {t("family.title")}
      </h2>

      {leftTitles ? (
        <div className={styles.left}>
          <p className={styles.leftText}>{t("family.left", { titles: text.titles(leftTitles), count: leftTitles.length })}</p>
          <button type="button" className={styles.undo} disabled={pending} onClick={onUndo}>
            {t("family.undo")}
          </button>
        </div>
      ) : null}

      {!leftTitles && family.games > 0 ? (
        <div className={styles.inFamily}>
          <div>
            <p className={styles.strong}>{t("family.inFamily")}</p>
            <p className={styles.muted}>
              {t("family.shared", { count: family.games, titles: text.titlesWithMore(family.shownTitles, family.moreCount) })}
            </p>
          </div>
          <p className={styles.warning}>{t("family.warning")}</p>
          <button type="button" className={styles.leave} onClick={() => setConfirming(true)}>
            {t("family.leave")}
          </button>
        </div>
      ) : null}

      {!leftTitles && family.games === 0 ? <p className={styles.none}>{t("family.none")}</p> : null}

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t("family.confirmTitle")}
        description={t("family.confirmDescription", { count: family.games })}
        confirmLabel={t("family.leave")}
        pending={pending}
        errorMessage={errorMessage}
        onConfirm={() => void leave()}
      />
    </section>
  );
}
