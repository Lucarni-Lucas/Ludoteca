"use client";

import { useTranslations } from "next-intl";
import { type CSSProperties, type KeyboardEvent, useState } from "react";

import { ArrowDownIcon, ArrowUpIcon, CloseIcon, EyeIcon, EyeOffIcon, PlusIcon, RestoreIcon } from "@/components/ui/icons";
import { MAX_STATUS_NAME_LENGTH, type StatusDirection } from "@/model/status/status-edit";
import { hasDefaultName, isActive, type Status, type StatusGroupView } from "@/model/status/status";
import type { StatusGroup } from "@/model/status/status-group";

import { useStatusNames } from "./status-names";
import styles from "./StatusSettings.module.css";
import { useStatusText } from "./status-text";

const ICON_SIZE = 18;
const PLUS_ICON_SIZE = 14;

type StatusSettingsProps = Readonly<{
  groups: readonly StatusGroupView[];
  onRename: (status: Status, name: string) => void;
  onMove: (status: Status, direction: StatusDirection) => void;
  onToggleActive: (status: Status) => void;
  onRemove: (status: Status) => void;
  /** «Restaurar nombre» de un estado de fábrica renombrado (`07` design.md §6). */
  onRestore: (status: Status) => void;
  onAdd: (group: StatusGroup) => void;
}>;

type StatusRowProps = Readonly<{
  status: Status;
  first: boolean;
  last: boolean;
}> &
  Omit<StatusSettingsProps, "groups" | "onAdd">;

/**
 * Una fila: «Subir» y «Bajar» en lugar de arrastrar, el punto con el color del grupo (no es un botón), el nombre
 * editable, «TUYO» y «Borrar» en los propios, «Restaurar nombre» en ese lugar en los de fábrica renombrados, y
 * «Desactivar» (`07` design.md §1 y §6).
 */
function StatusRow({ status, first, last, onRename, onMove, onToggleActive, onRemove, onRestore }: StatusRowProps) {
  const t = useTranslations("settings.statuses");
  const statusText = useStatusText();
  const shown = statusText.name(status);
  const [draft, setDraft] = useState(shown);
  const active = isActive(status);

  /** Vacío o igual que antes no cambia nada: vuelve al nombre de siempre. */
  function commit(): void {
    const name = draft.trim();

    if (name === "" || name === shown) {
      setDraft(shown);
      return;
    }

    onRename(status, name);
  }

  function handleKey(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.key === "Enter") {
      event.currentTarget.blur();
    }
  }

  return (
    <li className={styles.row} data-active={active}>
      <button
        type="button"
        className={`${styles.icon} ${styles.move}`}
        aria-label={t("up", { name: shown })}
        disabled={first}
        onClick={() => onMove(status, "up")}
      >
        <ArrowUpIcon size={ICON_SIZE} />
      </button>
      <button
        type="button"
        className={`${styles.icon} ${styles.move}`}
        aria-label={t("down", { name: shown })}
        disabled={last}
        onClick={() => onMove(status, "down")}
      >
        <ArrowDownIcon size={ICON_SIZE} />
      </button>
      <span
        className={styles.dot}
        aria-hidden="true"
        style={{ "--status-dot": `var(--color-status-${status.color})` } as CSSProperties}
      />
      <input
        className={styles.name}
        type="text"
        aria-label={t("name", { name: shown })}
        maxLength={MAX_STATUS_NAME_LENGTH}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={handleKey}
      />
      {status.systemKey === null ? <span className={styles.own}>{t("own")}</span> : null}
      <button
        type="button"
        className={styles.icon}
        aria-label={t("deactivate", { name: shown })}
        aria-pressed={!active}
        onClick={() => onToggleActive(status)}
      >
        {active ? <EyeIcon size={ICON_SIZE} /> : <EyeOffIcon size={ICON_SIZE} />}
      </button>
      {status.systemKey === null ? (
        <button type="button" className={styles.icon} aria-label={t("remove", { name: shown })} onClick={() => onRemove(status)}>
          <CloseIcon size={ICON_SIZE} />
        </button>
      ) : null}
      {status.systemKey !== null && !hasDefaultName(status) ? (
        <button type="button" className={styles.icon} aria-label={t("restore", { name: shown })} onClick={() => onRestore(status)}>
          <RestoreIcon size={ICON_SIZE} />
        </button>
      ) : null}
    </li>
  );
}

/** Los cuatro grupos fijos con sus estados, en el orden elegido (Escritorio-Estados y Movil-Estados). */
export function StatusSettings({ groups, onAdd, ...handlers }: StatusSettingsProps) {
  const t = useTranslations("settings.statuses");
  const statusText = useStatusText();
  // La pista de Dejado nombra «Abandonado» con su nombre actual (`07` design.md §17).
  const names = useStatusNames();

  return (
    <div className={styles.grid}>
      {groups.map(({ group, statuses }) => {
        const label = statusText.group(group);

        return (
          <section key={group} className={styles.group} aria-labelledby={`group-${group}`}>
            <div className={styles.header}>
              <h3 id={`group-${group}`} className={styles.groupTitle}>
                {label}
              </h3>
              <span className={styles.hint}>{t(`hints.${group}`, names)}</span>
            </div>
            <div className={styles.body}>
              <ul className={styles.list}>
                {statuses.map((status, index) => (
                  // La clave lleva el nombre: así un renombre que vuelve del servidor reinicia el campo.
                  <StatusRow
                    key={`${status.id}-${status.name}`}
                    status={status}
                    first={index === 0}
                    last={index === statuses.length - 1}
                    {...handlers}
                  />
                ))}
              </ul>
              <button type="button" className={styles.add} onClick={() => onAdd(group)}>
                <PlusIcon size={PLUS_ICON_SIZE} />
                {t("add", { group: label })}
              </button>
            </div>
          </section>
        );
      })}
    </div>
  );
}
