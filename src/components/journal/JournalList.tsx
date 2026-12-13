import { useTranslations } from "next-intl";

import controls from "@/components/ui/controls.module.css";
import { PlusIcon } from "@/components/ui/icons";
import { type JournalEntry, journalSummary, type LogEntry } from "@/model/journal/journal-entry";

import { useJournalText } from "./journal-text";
import styles from "./JournalList.module.css";

const PLUS_ICON_SIZE = 15;
const SEPARATOR_MARK = "·";

type JournalListProps = Readonly<{
  /** Ya ordenadas, de la más nueva a la más vieja. */
  entries: readonly JournalEntry[];
  today: string;
  onAdd: () => void;
  onEdit: (entry: LogEntry) => void;
  onRemove: (entry: JournalEntry) => void;
  disabled?: boolean;
}>;

/**
 * El diario de la ficha. El botón va una sola vez: en PC a la derecha del título y en el celu debajo de la lista,
 * como los dos diseños. Un cambio de estado no se edita, pero se puede borrar (07 design.md §1 y §4).
 */
export function JournalList({ entries, today, onAdd, onEdit, onRemove, disabled = false }: JournalListProps) {
  const t = useTranslations("journal");
  const text = useJournalText();
  const summary = text.summary(journalSummary(entries));

  return (
    <section className={styles.section} aria-labelledby="journal-title">
      <div className={styles.header}>
        <h2 id="journal-title" className={styles.heading}>
          <span className={styles.title}>{t("title")}</span>
          {summary ? (
            // Los espacios van afuera del separador: adentro, el nombre accesible los recorta. En el flex no se ven.
            <>
              {" "}
              <span className={controls.visuallyHidden}>{SEPARATOR_MARK}</span>{" "}
              <span className={styles.summary}>{summary}</span>
            </>
          ) : null}
        </h2>
        <button type="button" disabled={disabled} className={`${controls.primary} ${styles.add}`} onClick={onAdd}>
          <PlusIcon size={PLUS_ICON_SIZE} />
          {t("add")}
        </button>
      </div>
      {entries.length > 0 ? (
        <ol className={styles.list}>
          {entries.map((entry) => {
            const date = text.date(entry.occurredOn, today);
            const detail = text.detail(entry);

            return (
              <li key={entry.id} className={styles.entry}>
                <span className={styles.top}>
                  <span className={styles.date}>{date}</span>
                  {detail ? (
                    <span className={entry.kind === "log" ? styles.duration : styles.change}>{detail}</span>
                  ) : null}
                </span>
                {entry.note ? <span className={styles.note}>{entry.note}</span> : null}
                <span className={styles.actions}>
                  {entry.kind === "log" ? (
                    <button
                      type="button"
                      disabled={disabled}
                      className={controls.ghost}
                      aria-label={t("editLabel", { date })}
                      onClick={() => onEdit(entry)}
                    >
                      {t("edit")}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    disabled={disabled}
                    className={controls.ghost}
                    aria-label={t(entry.kind === "log" ? "removeLabel" : "removeChangeLabel", { date })}
                    onClick={() => onRemove(entry)}
                  >
                    {t("remove")}
                  </button>
                </span>
              </li>
            );
          })}
        </ol>
      ) : null}
    </section>
  );
}
