"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import controls from "@/components/ui/controls.module.css";
import { Modal } from "@/components/ui/Modal";
import { removalTargets } from "@/model/status/status-edit";
import type { Status, StatusGroupView } from "@/model/status/status";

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
 * Borrar un estado propio (`07` design.md §6). Con juegos, la misma ventana chica explica por qué hay que elegir
 * y ofrece un selector cerrado, sin nada elegido, con los estados activos: «Pasar y borrar» se habilita al elegir.
 */
export function RemoveStatusDialog({
  status,
  games,
  groups,
  pending,
  errorMessage,
  onOpenChange,
  onConfirm,
}: RemoveStatusDialogProps) {
  const t = useTranslations();
  const statusText = useStatusText();
  const [targetId, setTargetId] = useState("");
  const name = statusText.name(status);
  const title = t("settings.statuses.removeTitle", { name });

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
      description={t("settings.statuses.moveExplanation", { name, count: games })}
      footer={
        <>
          <button type="button" className={controls.secondary} onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </button>
          <button
            type="button"
            className={controls.danger}
            disabled={targetId === "" || pending}
            onClick={() => onConfirm(targetId)}
          >
            {t("settings.statuses.moveAndRemove")}
          </button>
        </>
      }
    >
      <label className={controls.field}>
        {t("settings.statuses.moveTo", { count: games })}
        <select className={controls.select} value={targetId} onChange={(event) => setTargetId(event.target.value)}>
          {/* Una pregunta no viene contestada de antemano: arranca en «Elegí un estado», que no se puede volver a elegir. */}
          <option value="" disabled>
            {t("settings.statuses.movePlaceholder")}
          </option>
          {removalTargets(groups, status.id).map(({ group, statuses }) => (
            <optgroup key={group} label={statusText.group(group)}>
              {statuses.map((target) => (
                <option key={target.id} value={target.id}>
                  {statusText.name(target)}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      {errorMessage ? <p className={controls.error}>{errorMessage}</p> : null}
    </Modal>
  );
}
