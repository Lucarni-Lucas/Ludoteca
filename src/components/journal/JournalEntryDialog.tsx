"use client";

import { useTranslations } from "next-intl";

import controls from "@/components/ui/controls.module.css";
import { Modal } from "@/components/ui/Modal";
import { type JournalEntryFormValues, useJournalEntryForm } from "@/hooks/use-journal-entry-form";
import { MAX_LOG_HOURS, MAX_LOG_NOTE_LENGTH, MINUTES_PER_HOUR, type LogEntry } from "@/model/journal/journal-entry";

import styles from "./JournalEntryDialog.module.css";

const NOTE_ROWS = 4;

type JournalEntryDialogProps = Readonly<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Lo que se edita; vacío es anotar algo nuevo. */
  entry: LogEntry | null;
  today: string;
  pending: boolean;
  errorMessage: string | null;
  onSave: (values: JournalEntryFormValues) => void;
}>;

/** Fecha, tiempo jugado y texto: con tiempo es una sesión y sin tiempo, una nota (07 design.md §4). */
export function JournalEntryDialog({ open, onOpenChange, entry, today, pending, errorMessage, onSave }: JournalEntryDialogProps) {
  const t = useTranslations();
  const form = useJournalEntryForm(entry, today);
  const message = form.empty ? t("errors.EMPTY_JOURNAL_ENTRY") : errorMessage;

  function save(): void {
    const values = form.submitted();

    if (values) {
      onSave(values);
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={entry ? t("journal.dialog.editTitle") : t("journal.dialog.title")}
      footer={
        <>
          <button type="button" className={controls.secondary} onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </button>
          <button type="button" className={controls.primary} disabled={pending} onClick={save}>
            {t("common.save")}
          </button>
        </>
      }
    >
      <label className={controls.field}>
        {t("journal.dialog.date")}
        <input
          className={controls.input}
          type="date"
          max={today}
          required
          value={form.values.occurredOn}
          onChange={(event) => form.setOccurredOn(event.target.value)}
        />
      </label>
      <fieldset className={styles.time}>
        <legend className={styles.legend}>{t("journal.dialog.time")}</legend>
        <label className={styles.unit}>
          <span className={controls.visuallyHidden}>{t("journal.dialog.hours")}</span>
          <input
            className={`${controls.input} ${controls.number}`}
            type="number"
            inputMode="numeric"
            min={0}
            max={MAX_LOG_HOURS}
            step={1}
            placeholder="0"
            value={form.values.hours}
            onChange={(event) => form.setHours(event.target.value)}
          />
          <span aria-hidden="true">{t("journal.dialog.hoursUnit")}</span>
        </label>
        <label className={styles.unit}>
          <span className={controls.visuallyHidden}>{t("journal.dialog.minutes")}</span>
          <input
            className={`${controls.input} ${controls.number}`}
            type="number"
            inputMode="numeric"
            min={0}
            max={MINUTES_PER_HOUR - 1}
            step={1}
            placeholder="0"
            value={form.values.minutes}
            onChange={(event) => form.setMinutes(event.target.value)}
          />
          <span aria-hidden="true">{t("journal.dialog.minutesUnit")}</span>
        </label>
      </fieldset>
      <label className={controls.field}>
        {t("journal.dialog.note")}
        <textarea
          className={controls.textarea}
          rows={NOTE_ROWS}
          maxLength={MAX_LOG_NOTE_LENGTH}
          value={form.values.note}
          onChange={(event) => form.setNote(event.target.value)}
        />
      </label>
      {message ? <p className={controls.error}>{message}</p> : null}
    </Modal>
  );
}
