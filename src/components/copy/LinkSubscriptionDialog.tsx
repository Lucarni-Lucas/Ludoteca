"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import controls from "@/components/ui/controls.module.css";
import { Modal } from "@/components/ui/Modal";
import type { SubscriptionOption } from "@/model/subscription/screen";

import styles from "./LinkSubscriptionDialog.module.css";

const NONE = "";

type LinkSubscriptionDialogProps = Readonly<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subscriptions: readonly SubscriptionOption[];
  pending: boolean;
  errorMessage: string | null;
  /** `null` la deja sin vincular. */
  onSave: (subscriptionId: string | null) => void;
}>;

/** «Vincular» o «Cambiar» en una copia Suscripción de la ficha: ninguna respuesta marcada al abrir (`09` design.md §7). */
export function LinkSubscriptionDialog({ open, onOpenChange, subscriptions, pending, errorMessage, onSave }: LinkSubscriptionDialogProps) {
  const t = useTranslations();
  const [chosen, setChosen] = useState<string | null>(null);
  const options = [...subscriptions.map(({ id, name }) => ({ id, name })), { id: NONE, name: t("copy.subscription.none") }];

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={t("copy.subscription.dialogTitle")}
      footer={
        <>
          <button type="button" className={controls.secondary} onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </button>
          <button
            type="button"
            className={controls.primary}
            disabled={pending || chosen === null}
            onClick={() => onSave(chosen === NONE ? null : chosen)}
          >
            {t("common.save")}
          </button>
        </>
      }
    >
      <fieldset className={styles.options}>
        <legend className={styles.legend}>{t("copy.subscription.question")}</legend>
        {options.map((option) => (
          <label key={option.id || "ninguna"} className={styles.option}>
            <input type="radio" name="suscripcion" value={option.id} checked={chosen === option.id} onChange={() => setChosen(option.id)} />
            {option.name}
          </label>
        ))}
      </fieldset>
      {errorMessage ? <p className={controls.error}>{errorMessage}</p> : null}
    </Modal>
  );
}
