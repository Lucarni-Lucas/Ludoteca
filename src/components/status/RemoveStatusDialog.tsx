"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import controls from "@/components/ui/controls.module.css";
import { Modal } from "@/components/ui/Modal";
import { removalTargets } from "@/model/status/status-edit";
import type { Status, StatusGroupView } from "@/model/status/status";

import { StatusOptions } from "./StatusOptions";
import { useStatusText } from "./status-text";

type RemoveStatusDialogProps = Readonly<{
  status: Status;
  /** Cuántos juegos tiene: sin juegos alcanza con confirmar. */
  games: number;
  groups: readonly StatusGroupView[];
  pending: boolean;
  errorMessage: string | null;
  onOpenChange: (open: boolean) => void;
  /** Con juegos, el estado al que pasan; sin juegos, vacío. */
  onConfirm: (targetId: string | null) => void;
}>;

/**
 * Borrar un estado propio (`07` design.md §6). Con juegos pregunta a qué estado pasan, con los activos y sin
 * ninguno elegido: «Pasar y borrar» se habilita recién al elegir.
 */
export function RemoveStatusDialog({ status, games, groups, pending, errorMessage, onOpenChange, onConfirm }: RemoveStatusDialogProps) {
  const t = useTranslations();
  const statusText = useStatusText();
  const [target, setTarget] = useState<Status | null>(null);
  const title = t("settings.statuses.removeTitle", { name: statusText.name(status) });

  if (games === 0) {
    return (
      <ConfirmDialog
        open
        onOpenChange={onOpenChange}
        title={title}
        description={t("settings.statuses.removeDescription")}
        confirmLabel={t("settings.statuses.removeConfirm")}
        pending={pending}
        errorMessage={errorMessage}
        onConfirm={() => onConfirm(null)}
      />
    );
  }

  return (
    <Modal
      open
      onOpenChange={onOpenChange}
      title={title}
      description={t("settings.statuses.moveQuestion", { count: games })}
      footer={
        <>
          <button type="button" className={controls.secondary} onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </button>
          <button
            type="button"
            className={controls.danger}
            disabled={target === null || pending}
            onClick={() => (target ? onConfirm(target.id) : undefined)}
          >
            {t("settings.statuses.moveAndRemove")}
          </button>
        </>
      }
    >
      <StatusOptions groups={removalTargets(groups, status.id)} selectedId={target?.id ?? null} onPick={setTarget} />
      {errorMessage ? <p className={controls.error}>{errorMessage}</p> : null}
    </Modal>
  );
}
