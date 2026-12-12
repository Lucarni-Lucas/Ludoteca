import { type CSSProperties, useId } from "react";

import controls from "@/components/ui/controls.module.css";
import type { Status, StatusGroupView } from "@/model/status/status";

import styles from "./StatusOptions.module.css";
import { useStatusText } from "./status-text";

type StatusOptionProps = Readonly<{ status: Status; selected: boolean; onPick: () => void }>;

/**
 * Un estado con la línea de qué significa debajo, solo en los de fábrica. La línea va como descripción y no en
 * el nombre del botón, que sigue siendo el del estado.
 */
function StatusOption({ status, selected, onPick }: StatusOptionProps) {
  const statusText = useStatusText();
  const meaningId = useId();
  const meaning = statusText.meaning(status);

  return (
    <button
      type="button"
      className={styles.option}
      aria-pressed={selected}
      aria-describedby={meaning ? meaningId : undefined}
      style={{ "--status-dot": `var(--color-status-${status.color})` } as CSSProperties}
      onClick={onPick}
    >
      <span className={styles.dot} />
      <span className={styles.label}>
        <span>{statusText.name(status)}</span>
        {meaning ? (
          <span id={meaningId} aria-hidden="true" className={styles.meaning}>
            {meaning}
          </span>
        ) : null}
      </span>
    </button>
  );
}

type StatusOptionsProps = Readonly<{
  groups: readonly StatusGroupView[];
  /** Vacío es «ninguno elegido»: una pregunta no viene contestada de antemano. */
  selectedId: string | null;
  onPick: (status: Status) => void;
  /** Cómo ocupa su lugar en la ventana que la usa. */
  className?: string;
}>;

/** Los estados agrupados, para elegir uno: el diálogo de estado y la ventana de borrar un estado (`07` design.md §6). */
export function StatusOptions({ groups, selectedId, onPick, className }: StatusOptionsProps) {
  const statusText = useStatusText();

  return (
    <div className={className ? `${styles.groups} ${className}` : styles.groups}>
      {groups.map(({ group, statuses }) => (
        <div key={group} className={styles.group}>
          <span className={controls.sectionLabel}>{statusText.group(group)}</span>
          <div className={styles.options}>
            {statuses.map((status) => (
              <StatusOption key={status.id} status={status} selected={status.id === selectedId} onPick={() => onPick(status)} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
