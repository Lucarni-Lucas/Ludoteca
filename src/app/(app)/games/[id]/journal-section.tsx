"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { JournalEntryDialog } from "@/components/journal/JournalEntryDialog";
import { JournalList } from "@/components/journal/JournalList";
import { useJournalText } from "@/components/journal/journal-text";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Toast } from "@/components/ui/Toast";
import type { JournalEntryFormValues } from "@/hooks/use-journal-entry-form";
import { useConnectivity } from "@/hooks/use-connectivity";
import { useServerAction } from "@/hooks/use-server-action";
import { useToast } from "@/hooks/use-toast";
import type { JournalEntry, LogEntry } from "@/model/journal/journal-entry";

import { addJournalEntryAction, removeJournalEntryAction, updateJournalEntryAction } from "./actions";

type JournalSectionProps = Readonly<{
  gameId: string;
  entries: readonly JournalEntry[];
  today: string;
}>;

/** Lo que se está editando: algo nuevo o la entrada elegida. */
type Editing = Readonly<{ entry: LogEntry | null }>;

export function JournalSection({ gameId, entries, today }: JournalSectionProps) {
  const t = useTranslations("journal");
  const { canSave } = useConnectivity();
  const text = useJournalText();
  const add = useServerAction(addJournalEntryAction);
  const update = useServerAction(updateJournalEntryAction);
  const remove = useServerAction(removeJournalEntryAction);
  const toast = useToast();
  const [editing, setEditing] = useState<Editing | null>(null);
  const [removing, setRemoving] = useState<JournalEntry | null>(null);
  const save = editing?.entry ? update : add;

  async function saveEntry(values: JournalEntryFormValues): Promise<void> {
    const result = editing?.entry
      ? await update.run(gameId, editing.entry.id, values)
      : await add.run(gameId, values);

    if (result.ok) {
      toast.show(editing?.entry ? t("updated") : t("saved"));
      setEditing(null);
    }
  }

  async function removeEntry(entry: JournalEntry): Promise<void> {
    const result = await remove.run(gameId, entry.id);

    if (result.ok) {
      setRemoving(null);
      toast.show(t(entry.kind === "log" ? "removed" : "changeRemoved"));
    }
  }

  function openDialog(entry: LogEntry | null): void {
    add.clearError();
    update.clearError();
    setEditing({ entry });
  }

  return (
    <>
      <JournalList entries={entries} today={today} onAdd={() => openDialog(null)} onEdit={openDialog} onRemove={setRemoving}
        disabled={!canSave}
      />

      {editing ? (
        <JournalEntryDialog
          // Cada apertura arranca con la entrada elegida, sin lo que quedó de la anterior.
          key={editing.entry?.id ?? "nueva"}
          open
          onOpenChange={(open) => setEditing(open ? editing : null)}
          entry={editing.entry}
          today={today}
          pending={save.pending}
          errorMessage={save.errorMessage}
          onSave={(values) => void saveEntry(values)}
        />
      ) : null}

      {removing ? (
        <ConfirmDialog
          open
          onOpenChange={(open) => setRemoving(open ? removing : null)}
          title={t(removing.kind === "log" ? "removeTitle" : "removeChangeTitle")}
          description={text.removeDescription(removing, today)}
          confirmLabel={t("remove")}
          pending={remove.pending}
          errorMessage={remove.errorMessage}
          onConfirm={() => void removeEntry(removing)}
        />
      ) : null}

      <Toast message={toast.message} onExpire={toast.clear} />
    </>
  );
}
