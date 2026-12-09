"use client";

import { useTranslations } from "next-intl";

import { StoreSelect } from "@/components/copy/StoreSelect";
import controls from "@/components/ui/controls.module.css";
import { CurrencyPicker } from "@/components/ui/CurrencyPicker";
import { Modal } from "@/components/ui/Modal";
import { type PriceSeenFormValues, usePriceSeenForm } from "@/hooks/use-price-seen-form";
import type { PriceSeen } from "@/model/game/price-seen";
import type { Store } from "@/model/store/store";

type PriceSeenDialogProps = Readonly<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Lo que se edita; vacío es anotar algo nuevo. */
  seen: PriceSeen | null;
  stores: readonly Store[];
  today: string;
  pending: boolean;
  errorMessage: string | null;
  onSave: (values: PriceSeenFormValues) => void;
}>;

/** Solo la tienda es obligatoria: el link, el precio con su moneda y la fecha dicen «Opcional». */
export function PriceSeenDialog({ open, onOpenChange, seen, stores, today, pending, errorMessage, onSave }: PriceSeenDialogProps) {
  const t = useTranslations();
  const form = usePriceSeenForm(seen, today);

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={seen ? t("game.buy.dialog.editTitle") : t("game.buy.dialog.title")}
      footer={
        <>
          <button type="button" className={controls.secondary} onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </button>
          <button type="button" className={controls.primary} disabled={pending} onClick={() => onSave(form.submitted())}>
            {t("common.save")}
          </button>
        </>
      }
    >
      <StoreSelect
        label={t("copy.fields.store")}
        stores={stores}
        value={form.values.storeId}
        otherName={form.values.otherStoreName}
        onChange={form.setStore}
        onOtherNameChange={form.setOtherStoreName}
      />
      <label className={controls.field}>
        {t("game.buy.dialog.url")}
        <input
          className={controls.input}
          type="url"
          inputMode="url"
          value={form.values.url}
          onChange={(event) => form.setUrl(event.target.value)}
        />
      </label>
      <label className={controls.field}>
        {t("game.buy.dialog.price")}
        <input
          className={controls.input}
          type="text"
          inputMode="decimal"
          value={form.values.price}
          onChange={(event) => form.setPrice(event.target.value)}
        />
      </label>
      <CurrencyPicker
        label={t("game.buy.dialog.currency")}
        value={form.values.currency || null}
        onChange={form.setCurrency}
      />
      <label className={controls.field}>
        {t("game.buy.dialog.seenOn")}
        <input
          className={controls.input}
          type="date"
          max={today}
          value={form.values.seenOn}
          onChange={(event) => form.setSeenOn(event.target.value)}
        />
      </label>
      {errorMessage ? <p className={controls.error}>{errorMessage}</p> : null}
    </Modal>
  );
}
