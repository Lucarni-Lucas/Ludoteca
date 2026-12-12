"use client";

import { useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";

import { useStatusText } from "@/components/status/status-text";
import { StatusSettings } from "@/components/status/StatusSettings";
import controls from "@/components/ui/controls.module.css";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Modal } from "@/components/ui/Modal";
import { Toast } from "@/components/ui/Toast";
import { useServerAction } from "@/hooks/use-server-action";
import { useToast } from "@/hooks/use-toast";
import { MAX_STATUS_NAME_LENGTH, type StatusDirection } from "@/model/status/status-edit";
import { isActive, type Status, type StatusGroupView } from "@/model/status/status";
import type { StatusGroup } from "@/model/status/status-group";

import {
  createStatusAction,
  moveStatusAction,
  removeStatusAction,
  renameStatusAction,
  setStatusActiveAction,
} from "./actions";
import styles from "./page.module.css";

type StatusesScreenProps = Readonly<{
  groups: readonly StatusGroupView[];
  /** «Motivos para dejar un juego», debajo de los estados. */
  reasons?: ReactNode;
}>;

/** Ajustes › Estados y motivos. Cada cambio se guarda enseguida y lo dice un aviso. */
export function StatusesScreen({ groups, reasons }: StatusesScreenProps) {
  const t = useTranslations();
  const statusText = useStatusText();
  const rename = useServerAction(renameStatusAction);
  const move = useServerAction(moveStatusAction);
  const setActive = useServerAction(setStatusActiveAction);
  const create = useServerAction(createStatusAction);
  const remove = useServerAction(removeStatusAction);
  const toast = useToast();
  const [creating, setCreating] = useState<StatusGroup | null>(null);
  const [newName, setNewName] = useState("");
  const [removing, setRemoving] = useState<Status | null>(null);
  const error = rename.errorMessage ?? move.errorMessage ?? setActive.errorMessage;

  async function renameStatus(status: Status, name: string): Promise<void> {
    const result = await rename.run(status.id, name);

    if (result.ok) {
      toast.show(t(result.data === "renamed" ? "settings.statuses.renamed" : "settings.statuses.unchanged"));
    }
  }

  async function moveStatus(status: Status, direction: StatusDirection): Promise<void> {
    await move.run(status.id, direction);
  }

  async function toggleActive(status: Status): Promise<void> {
    const active = !isActive(status);
    const result = await setActive.run(status.id, active);

    if (result.ok) {
      const name = statusText.name(status);
      toast.show(t(active ? "settings.statuses.activated" : "settings.statuses.deactivated", { name }));
    }
  }

  function openCreate(group: StatusGroup): void {
    create.clearError();
    setNewName("");
    setCreating(group);
  }

  async function createStatus(group: StatusGroup): Promise<void> {
    const result = await create.run(group, newName);

    if (result.ok) {
      setCreating(null);
      toast.show(t("settings.statuses.created", { name: result.data.name }));
    }
  }

  async function removeStatus(status: Status): Promise<void> {
    const result = await remove.run(status.id);

    if (result.ok) {
      setRemoving(null);
      toast.show(t("settings.statuses.removed"));
    }
  }

  return (
    <div className={styles.page}>
      <div>
        <h2 className={styles.title}>{t("settings.statuses.title")}</h2>
        <p className={styles.description}>{t("settings.statuses.description")}</p>
      </div>
      {error ? <p className={controls.error}>{error}</p> : null}
      <StatusSettings
        groups={groups}
        onRename={(status, name) => void renameStatus(status, name)}
        onMove={(status, direction) => void moveStatus(status, direction)}
        onToggleActive={(status) => void toggleActive(status)}
        onRemove={(status) => {
          remove.clearError();
          setRemoving(status);
        }}
        onAdd={openCreate}
      />
      {reasons}

      {creating ? (
        <Modal
          open
          onOpenChange={(open) => setCreating(open ? creating : null)}
          title={t("settings.statuses.add", { group: statusText.group(creating) })}
          footer={
            <>
              <button type="button" className={controls.secondary} onClick={() => setCreating(null)}>
                {t("common.cancel")}
              </button>
              <button
                type="button"
                className={controls.primary}
                disabled={create.pending}
                onClick={() => void createStatus(creating)}
              >
                {t("settings.statuses.create")}
              </button>
            </>
          }
        >
          <label className={controls.field}>
            {t("settings.statuses.newName")}
            <input
              className={controls.input}
              type="text"
              maxLength={MAX_STATUS_NAME_LENGTH}
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
            />
          </label>
          {create.errorMessage ? <p className={controls.error}>{create.errorMessage}</p> : null}
        </Modal>
      ) : null}

      {removing ? (
        <ConfirmDialog
          open
          onOpenChange={(open) => setRemoving(open ? removing : null)}
          title={t("settings.statuses.removeTitle", { name: statusText.name(removing) })}
          description={t("settings.statuses.removeDescription")}
          confirmLabel={t("settings.statuses.removeConfirm")}
          pending={remove.pending}
          errorMessage={remove.errorMessage}
          onConfirm={() => void removeStatus(removing)}
        />
      ) : null}

      <Toast message={toast.message} onExpire={toast.clear} />
    </div>
  );
}
