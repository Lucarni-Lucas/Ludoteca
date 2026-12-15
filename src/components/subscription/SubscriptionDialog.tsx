"use client";

import { useTranslations } from "next-intl";
import { useId } from "react";

import controls from "@/components/ui/controls.module.css";
import { CurrencyPicker } from "@/components/ui/CurrencyPicker";
import { Modal } from "@/components/ui/Modal";
import {
  type SubscriptionEditFormInput,
  type SubscriptionFormInput,
  type SubscriptionFormValues,
  type SubscriptionKind,
  useSubscriptionForm,
} from "@/hooks/use-subscription-form";
import { BILLING_PERIODS, type Subscription } from "@/model/subscription/subscription";

import styles from "./SubscriptionDialog.module.css";

type SubscriptionDialogProps = Readonly<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Lo que se edita; vacío es agregar una nueva. */
  subscription: Subscription | null;
  today: string;
  pending: boolean;
  errorMessage: string | null;
  onAdd: (values: SubscriptionFormInput) => void;
  onEdit: (id: string, values: SubscriptionEditFormInput) => void;
  onEnd: (subscription: Subscription) => void;
}>;

type FieldsProps = Readonly<{ values: SubscriptionFormValues; change: (changes: Partial<SubscriptionFormValues>) => void }>;

const KINDS: readonly SubscriptionKind[] = ["renewing", "prepaid"];

function RenewingFields({ values, change, withPrice }: FieldsProps & Readonly<{ withPrice: boolean }>) {
  const t = useTranslations("subscriptions");
  const hintId = useId();

  return (
    <>
      {withPrice ? (
        <div className={styles.priceField}>
          <label className={controls.field}>
            {t("dialog.price")}
            <input
              className={controls.input}
              type="text"
              inputMode="decimal"
              aria-describedby={hintId}
              value={values.price}
              onChange={(event) => change({ price: event.target.value })}
            />
          </label>
          <span id={hintId} className={styles.hint}>
            {t("priceHint")}
          </span>
        </div>
      ) : null}
      <CurrencyPicker label={t("dialog.currency")} value={values.currency || null} onChange={(currency) => change({ currency })} />
      <label className={controls.field}>
        {t("dialog.period")}
        <select className={controls.input} value={values.periodMonths} onChange={(event) => change({ periodMonths: event.target.value })}>
          {BILLING_PERIODS.map((months) => (
            <option key={months} value={months}>
              {t(`renewing.period.${months}`)}
            </option>
          ))}
        </select>
      </label>
      <label className={controls.field}>
        {t("dialog.nextCharge")}
        <input className={controls.input} type="date" value={values.nextChargeOn} onChange={(event) => change({ nextChargeOn: event.target.value })} />
      </label>
    </>
  );
}

function PrepaidFields({ values, change }: FieldsProps) {
  const t = useTranslations("subscriptions.dialog");

  return (
    <>
      <label className={controls.field}>
        {t("description")}
        <input className={controls.input} type="text" value={values.description} onChange={(event) => change({ description: event.target.value })} />
      </label>
      <label className={controls.field}>
        {t("startedOn")}
        <input className={controls.input} type="date" value={values.startedOn} onChange={(event) => change({ startedOn: event.target.value })} />
      </label>
      <label className={controls.field}>
        {t("expiresOn")}
        <input className={controls.input} type="date" value={values.expiresOn} onChange={(event) => change({ expiresOn: event.target.value })} />
      </label>
    </>
  );
}

/** Agregar y editar en una sola ventana; «Terminar» va al final, al editar (`09` design.md §5 y §6). */
export function SubscriptionDialog(props: SubscriptionDialogProps) {
  const { open, onOpenChange, subscription, today, pending, errorMessage, onAdd, onEdit, onEnd } = props;
  const t = useTranslations();
  const form = useSubscriptionForm(subscription, today);
  const { values, change } = form;

  function save(): void {
    if (subscription) {
      const edited = form.edited();
      if (edited) {
        onEdit(subscription.id, edited);
      }
      return;
    }

    const added = form.added();
    if (added) {
      onAdd(added);
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={subscription ? t("subscriptions.dialog.editTitle", { name: subscription.name }) : t("subscriptions.dialog.addTitle")}
      footer={
        <>
          <button type="button" className={controls.secondary} onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </button>
          <button type="button" className={controls.primary} disabled={pending || values.kind === null} onClick={save}>
            {t("common.save")}
          </button>
        </>
      }
    >
      {subscription ? null : (
        <fieldset className={styles.question}>
          <legend className={styles.legend}>{t("subscriptions.dialog.renewsQuestion")}</legend>
          <div className={styles.answers}>
            {KINDS.map((kind) => (
              <button key={kind} type="button" className={controls.pill} aria-pressed={values.kind === kind} onClick={() => change({ kind })}>
                {kind === "renewing" ? t("subscriptions.dialog.renewsYes") : t("subscriptions.dialog.renewsNo")}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      {values.kind === null ? null : (
        <>
          <label className={controls.field}>
            {t("subscriptions.dialog.name")}
            <input className={controls.input} type="text" value={values.name} onChange={(event) => change({ name: event.target.value })} />
          </label>
          {values.kind === "renewing" ? <RenewingFields values={values} change={change} withPrice={subscription === null} /> : <PrepaidFields values={values} change={change} />}
        </>
      )}
      {errorMessage ? <p className={controls.error}>{errorMessage}</p> : null}
      {subscription ? (
        <button type="button" className={`${controls.danger} ${styles.end}`} onClick={() => onEnd(subscription)}>
          {t("subscriptions.dialog.end")}
        </button>
      ) : null}
    </Modal>
  );
}
