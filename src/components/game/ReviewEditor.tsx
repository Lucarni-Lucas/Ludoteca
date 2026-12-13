"use client";

import { useTranslations } from "next-intl";
import { useId, useState } from "react";

import controls from "@/components/ui/controls.module.css";
import { MAX_REVIEW_LENGTH } from "@/model/game/review";

import styles from "./ReviewEditor.module.css";

const REVIEW_ROWS = 5;

type ReviewEditorProps = Readonly<{
  review: string | null;
  pending: boolean;
  errorMessage: string | null;
  onSave: (text: string) => void;
  /** Sin conexión: la reseña se lee, pero no se edita ni se guarda. */
  disabled?: boolean;
}>;

/** «Tu reseña» con «Guardar reseña», que se habilita solo si el texto cambió (`07` design.md §9). */
export function ReviewEditor({ review, pending, errorMessage, onSave, disabled = false }: ReviewEditorProps) {
  const t = useTranslations("game.review");
  const id = useId();
  const [text, setText] = useState(review ?? "");
  const changed = text.trim() !== (review ?? "");

  return (
    <section className={styles.section}>
      <label htmlFor={id} className={styles.title}>
        {t("title")}
      </label>
      <textarea
        id={id}
        className={`${controls.textarea} ${styles.text}`}
        readOnly={disabled}
        rows={REVIEW_ROWS}
        maxLength={MAX_REVIEW_LENGTH}
        placeholder={t("placeholder")}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      {errorMessage ? <p className={controls.error}>{errorMessage}</p> : null}
      <button
        type="button"
        className={`${controls.secondary} ${styles.save}`}
        // Sin cambios, `aria-disabled` y no `disabled`: sigue en el recorrido con el teclado y no hace nada.
        // Sin conexión, `disabled`, como los demás botones que guardan.
        aria-disabled={!changed || pending}
        disabled={disabled}
        onClick={() => {
          if (changed && !pending) {
            onSave(text);
          }
        }}
      >
        {t("save")}
      </button>
    </section>
  );
}
