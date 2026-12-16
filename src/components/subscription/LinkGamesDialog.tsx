"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { Checkbox } from "@/components/ui/Checkbox";
import controls from "@/components/ui/controls.module.css";
import { Modal } from "@/components/ui/Modal";
import type { SubscriptionCopy } from "@/model/subscription/linking";

import styles from "./SubscriptionDialog.module.css";

type LinkGamesDialogProps = Readonly<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subscriptionName: string;
  copies: readonly SubscriptionCopy[];
  pending: boolean;
  errorMessage: string | null;
  onLink: (copyIds: readonly string[]) => void;
}>;

/** Las copias Suscripción sin vincular, para tildar varias; ninguna tildada al abrir (spec «Vincular varias»). */
export function LinkGamesDialog({ open, onOpenChange, subscriptionName, copies, pending, errorMessage, onLink }: LinkGamesDialogProps) {
  const t = useTranslations();
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set());

  function toggle(copyId: string, on: boolean): void {
    setChecked((current) => {
      const next = new Set(current);
      if (on) {
        next.add(copyId);
      } else {
        next.delete(copyId);
      }
      return next;
    });
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={t("subscriptions.link.title", { name: subscriptionName })}
      description={t("subscriptions.link.description")}
      footer={
        <>
          <button type="button" className={controls.secondary} onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </button>
          <button type="button" className={controls.primary} disabled={pending || checked.size === 0} onClick={() => onLink([...checked])}>
            {t("subscriptions.link.confirm")}
          </button>
        </>
      }
    >
      <div className={styles.checks}>
        {copies.map((copy) => (
          <Checkbox
            key={copy.copyId}
            label={`${copy.gameTitle} · ${copy.storeName}`}
            checked={checked.has(copy.copyId)}
            onCheckedChange={(on) => toggle(copy.copyId, on)}
          />
        ))}
      </div>
      {errorMessage ? <p className={controls.error}>{errorMessage}</p> : null}
    </Modal>
  );
}
