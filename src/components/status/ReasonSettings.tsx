"use client";

import { useTranslations } from "next-intl";
import { type KeyboardEvent, useState } from "react";

import controls from "@/components/ui/controls.module.css";
import { CloseIcon, PlusIcon } from "@/components/ui/icons";
import { MAX_REASON_NAME_LENGTH, type Reason } from "@/model/status/reason";

import styles from "./ReasonSettings.module.css";
import { useReasonText } from "./reason-text";
import { useStatusNames } from "./status-names";

const ICON_SIZE = 14;
const MIN_FIELD_SIZE = 4;

type ReasonSettingsProps = Readonly<{
  reasons: readonly Reason[];
  onAdd: () => void;
  onRename: (reason: Reason, name: string) => void;
  onRemove: (reason: Reason) => void;
}>;

type ReasonChipProps = Readonly<{ reason: Reason }> & Omit<ReasonSettingsProps, "reasons" | "onAdd">;

/** Cada motivo se renombra en su campo, al salir o con Enter, y se quita con la «×» (`07` design.md §1). */
function ReasonChip({ reason, onRename, onRemove }: ReasonChipProps) {
  const t = useTranslations("settings.reasons");
  const reasonText = useReasonText();
  const shown = reasonText.name(reason);
  const [draft, setDraft] = useState(shown);

  function commit(): void {
    const name = draft.trim();

    if (name === "" || name === shown) {
      setDraft(shown);
      return;
    }

    onRename(reason, name);
  }

  function handleKey(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.key === "Enter") {
      event.currentTarget.blur();
    }
  }

  return (
    <li className={styles.chip}>
      <input
        className={styles.name}
        type="text"
        size={Math.max(draft.length, MIN_FIELD_SIZE)}
        maxLength={MAX_REASON_NAME_LENGTH}
        aria-label={t("name", { name: shown })}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={handleKey}
      />
      <button type="button" className={styles.remove} aria-label={t("remove", { name: shown })} onClick={() => onRemove(reason)}>
        <CloseIcon size={ICON_SIZE} />
      </button>
    </li>
  );
}

/** «Motivos para dejar un juego»: aparecen al pasar un juego a «Abandonado», con el nombre que tenga hoy. */
export function ReasonSettings({ reasons, onAdd, ...handlers }: ReasonSettingsProps) {
  const t = useTranslations("settings.reasons");
  const names = useStatusNames();

  return (
    <section className={styles.section} aria-labelledby="reasons-title">
      <div>
        <h2 id="reasons-title" className={styles.title}>
          {t("title")}
        </h2>
        <p className={styles.description}>{t("description", { abandoned: names.abandoned })}</p>
      </div>
      <ul className={styles.list}>
        {reasons.map((reason) => (
          // La clave lleva el nombre: así un renombre que vuelve del servidor reinicia el campo.
          <ReasonChip key={`${reason.id}-${reason.name}`} reason={reason} {...handlers} />
        ))}
        <li>
          <button type="button" className={`${controls.pill} ${styles.add}`} onClick={onAdd}>
            <PlusIcon size={ICON_SIZE} />
            {t("add")}
          </button>
        </li>
      </ul>
    </section>
  );
}
