"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import controls from "@/components/ui/controls.module.css";
import { Modal } from "@/components/ui/Modal";

type ReactivateDialogProps = Readonly<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subscriptionName: string;
  today: string;
  pending: boolean;
  errorMessage: string | null;
  onReactivate: (expiresOn: string) => void;
}>;

/** Una que no se renueva vuelve con un vencimiento nuevo, posterior a hoy (`09` design.md §6). */
export function ReactivateDialog({ open, onOpenChange, subscriptionName, today, pending, errorMessage, onReactivate }: ReactivateDialogProps) {
  const t = useTranslations();
  const [expiresOn, setExpiresOn] = useState("");

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={t("subscriptions.reactivate.title", { name: subscriptionName })}
      footer={
        <>
          <button type="button" className={controls.secondary} onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </button>
          <button type="button" className={controls.primary} disabled={pending || expiresOn === ""} onClick={() => onReactivate(expiresOn)}>
            {t("subscriptions.reactivate.confirm")}
          </button>
        </>
      }
    >
      <label className={controls.field}>
        {t("subscriptions.dialog.expiresOn")}
        <input className={controls.input} type="date" min={today} value={expiresOn} onChange={(event) => setExpiresOn(event.target.value)} />
      </label>
      {errorMessage ? <p className={controls.error}>{errorMessage}</p> : null}
    </Modal>
  );
}
