"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import controls from "@/components/ui/controls.module.css";
import { Modal } from "@/components/ui/Modal";
import type { Store } from "@/model/store/store";
import type { SubscriptionOption } from "@/model/subscription/screen";

import { type CopyRowDraft, CopyRowFields, EMPTY_COPY_ROW, toCopyRowValues } from "./CopyRowFields";

/** `subscriptionId`, solo en una copia Suscripción vinculada al agregarla (`09` design.md §7). */
export type NewCopyValues = CopyRowDraft & Readonly<{ acquiredOn: string; subscriptionId?: string }>;

type CopyDialogProps = Readonly<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stores: readonly Store[];
  pending: boolean;
  errorMessage: string | null;
  onSave: (values: NewCopyValues) => void;
  /** Las suscripciones activas: con el tipo «Suscripción» se pregunta de cuál es. */
  subscriptions?: readonly SubscriptionOption[];
}>;

const NO_SUBSCRIPTION = "";

export function CopyDialog({ open, onOpenChange, stores, pending, errorMessage, onSave, subscriptions = [] }: CopyDialogProps) {
  const t = useTranslations();
  const [row, setRow] = useState<CopyRowDraft>(EMPTY_COPY_ROW);
  const [acquiredOn, setAcquiredOn] = useState("");
  const [subscriptionId, setSubscriptionId] = useState(NO_SUBSCRIPTION);
  const asksSubscription = row.kind === "subscription" && subscriptions.length > 0;
  const linked = asksSubscription && subscriptionId !== NO_SUBSCRIPTION ? { subscriptionId } : {};

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={t("copy.dialog.title")}
      footer={
        <>
          <button type="button" className={controls.secondary} onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </button>
          <button
            type="button"
            className={controls.primary}
            disabled={pending}
            onClick={() => onSave({ ...toCopyRowValues(row), acquiredOn, ...linked })}
          >
            {t("copy.dialog.save")}
          </button>
        </>
      }
    >
      <CopyRowFields stores={stores} value={row} onChange={(changes) => setRow((current) => ({ ...current, ...changes }))} />
      {asksSubscription ? (
        <label className={controls.field}>
          {t("copy.subscription.question")}
          <select className={controls.input} value={subscriptionId} onChange={(event) => setSubscriptionId(event.target.value)}>
            <option value={NO_SUBSCRIPTION}>{t("copy.subscription.none")}</option>
            {subscriptions.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <label className={controls.field}>
        {t("copy.dialog.acquiredOn")}
        <input
          className={controls.input}
          type="date"
          value={acquiredOn}
          onChange={(event) => setAcquiredOn(event.target.value)}
        />
      </label>
      {errorMessage ? <p className={controls.error}>{errorMessage}</p> : null}
    </Modal>
  );
}
