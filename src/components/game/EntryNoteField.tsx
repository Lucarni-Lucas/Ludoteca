import { useTranslations } from "next-intl";

import controls from "@/components/ui/controls.module.css";
import { MAX_LOG_NOTE_LENGTH } from "@/model/journal/journal-entry";

const NOTE_ROWS = 3;

type EntryNoteFieldProps = Readonly<{
  value: string;
  onChange: (note: string) => void;
}>;

/** «Nota (opcional)», al final del alta: queda en el diario del juego con la fecha de hoy (`07` design.md §1). */
export function EntryNoteField({ value, onChange }: EntryNoteFieldProps) {
  const t = useTranslations("add.form");

  return (
    <label className={controls.field}>
      {t("note")}
      <textarea
        className={controls.textarea}
        rows={NOTE_ROWS}
        maxLength={MAX_LOG_NOTE_LENGTH}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}
