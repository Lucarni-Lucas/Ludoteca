"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { useReasonText } from "@/components/status/reason-text";
import { ReasonSettings } from "@/components/status/ReasonSettings";
import controls from "@/components/ui/controls.module.css";
import { Modal } from "@/components/ui/Modal";
import { Toast } from "@/components/ui/Toast";
import { useServerAction } from "@/hooks/use-server-action";
import { useToast } from "@/hooks/use-toast";
import { MAX_REASON_NAME_LENGTH, type Reason } from "@/model/status/reason";

import { addReasonAction, removeReasonAction, renameReasonAction } from "./actions";

/** Agregar, renombrar y quitar motivos; cada cambio se guarda enseguida y lo dice un aviso. */
export function ReasonsSection({ reasons }: Readonly<{ reasons: readonly Reason[] }>) {
  const t = useTranslations();
  const reasonText = useReasonText();
  const add = useServerAction(addReasonAction);
  const rename = useServerAction(renameReasonAction);
  const remove = useServerAction(removeReasonAction);
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const error = rename.errorMessage ?? remove.errorMessage;

  async function addReason(): Promise<void> {
    const result = await add.run(newName);

    if (result.ok) {
      setAdding(false);
      toast.show(t("settings.reasons.added", { name: result.data.name }));
    }
  }

  async function renameReason(reason: Reason, name: string): Promise<void> {
    const result = await rename.run(reason.id, name);

    if (result.ok) {
      toast.show(t(result.data ? "settings.reasons.renamed" : "settings.reasons.unchanged"));
    }
  }

  async function removeReason(reason: Reason): Promise<void> {
    const result = await remove.run(reason.id);

    if (result.ok) {
      toast.show(t("settings.reasons.removed", { name: reasonText.name(reason) }));
    }
  }

  function openAdd(): void {
    add.clearError();
    setNewName("");
    setAdding(true);
  }

  return (
    <>
      <ReasonSettings
        reasons={reasons}
        onAdd={openAdd}
        onRename={(reason, name) => void renameReason(reason, name)}
        onRemove={(reason) => void removeReason(reason)}
      />
      {error ? <p className={controls.error}>{error}</p> : null}

      {adding ? (
        <Modal
          open
          onOpenChange={setAdding}
          title={t("settings.reasons.add")}
          footer={
            <>
              <button type="button" className={controls.secondary} onClick={() => setAdding(false)}>
                {t("common.cancel")}
              </button>
              <button type="button" className={controls.primary} disabled={add.pending} onClick={() => void addReason()}>
                {t("settings.reasons.create")}
              </button>
            </>
          }
        >
          <label className={controls.field}>
            {t("settings.reasons.newName")}
            <input
              className={controls.input}
              type="text"
              maxLength={MAX_REASON_NAME_LENGTH}
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
            />
          </label>
          {add.errorMessage ? <p className={controls.error}>{add.errorMessage}</p> : null}
        </Modal>
      ) : null}

      <Toast message={toast.message} onExpire={toast.clear} />
    </>
  );
}
