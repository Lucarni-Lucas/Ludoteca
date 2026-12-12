"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import controls from "@/components/ui/controls.module.css";
import { MAX_LOG_NOTE_LENGTH } from "@/model/journal/journal-entry";
import type { Reason } from "@/model/status/reason";

import styles from "./AbandonForm.module.css";
import { useReasonText } from "./reason-text";

const NOTE_ROWS = 3;

export type AbandonFormValues = Readonly<{ reasonIds: readonly string[]; note: string }>;

export type AbandonFormProps = Readonly<{
  /** El nombre del estado guardado, como lo ve el usuario. */
  statusName: string;
  reasons: readonly Reason[];
  pending: boolean;
  errorMessage: string | null;
  onSave: (values: AbandonFormValues) => void;
  onSkip: () => void;
}>;

/**
 * El cuerpo de «¿Por qué lo dejás?», después de guardar «Abandonado» (`07` design.md §7); el título lo pone la
 * ventana. «Guardar» se habilita con un motivo o una nota: así nunca hace lo mismo que «Saltear».
 */
export function AbandonForm({ statusName, reasons, pending, errorMessage, onSave, onSkip }: AbandonFormProps) {
  const t = useTranslations("status.abandon");
  const reasonText = useReasonText();
  const [picked, setPicked] = useState<readonly string[]>([]);
  const [note, setNote] = useState("");
  const filled = picked.length > 0 || note.trim() !== "";

  function toggle(reasonId: string): void {
    setPicked((current) => (current.includes(reasonId) ? current.filter((id) => id !== reasonId) : [...current, reasonId]));
  }

  return (
    <div className={styles.form}>
      <p className={styles.saved} role="status">
        {t("saved", { status: statusName })}
      </p>
      <p className={styles.hint}>{t("hint")}</p>
      {reasons.length > 0 ? (
        <fieldset className={styles.reasons}>
          <legend className={styles.legend}>{t("reasons")}</legend>
          <div className={styles.pills}>
            {reasons.map((reason) => (
              <button
                key={reason.id}
                type="button"
                className={controls.pill}
                aria-pressed={picked.includes(reason.id)}
                onClick={() => toggle(reason.id)}
              >
                {reasonText.name(reason)}
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}
      <label className={controls.field}>
        {t("note")}
        <textarea
          className={controls.textarea}
          rows={NOTE_ROWS}
          maxLength={MAX_LOG_NOTE_LENGTH}
          placeholder={t("notePlaceholder")}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </label>
      {errorMessage ? <p className={controls.error}>{errorMessage}</p> : null}
      <div className={styles.actions}>
        <button type="button" className={controls.secondary} onClick={onSkip}>
          {t("skip")}
        </button>
        <button
          type="button"
          className={controls.primary}
          disabled={!filled || pending}
          onClick={() => onSave({ reasonIds: picked, note })}
        >
          {t("save")}
        </button>
      </div>
    </div>
  );
}
