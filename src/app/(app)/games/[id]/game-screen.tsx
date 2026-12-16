"use client";

import { useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";

import { EditGameDialog, type EditGameValues } from "@/components/game/EditGameDialog";
import { GameCover } from "@/components/game/GameCover";
import { GameFacts, GameHeaderFacts } from "@/components/game/GameFacts";
import { PlayedHoursDialog } from "@/components/game/PlayedHoursDialog";
import { ScoreControl } from "@/components/game/ScoreControl";
import { BackLink } from "@/components/layout/BackLink";
import type { AbandonFormValues } from "@/components/status/AbandonForm";
import { StatusCard } from "@/components/status/StatusCard";
import { StatusDialog } from "@/components/status/StatusDialog";
import { HELP } from "@/components/ui/help-texts";
import { HelpTip } from "@/components/ui/HelpTip";
import { useConnectivity } from "@/hooks/use-connectivity";
import { useServerAction } from "@/hooks/use-server-action";
import { effectiveCover, effectiveEndless, isManual, type LibraryGame } from "@/model/game/library-game";
import type { Reason } from "@/model/status/reason";
import { isAbandoned, type MarkChoice, type StatusGroupView } from "@/model/status/status";
import { selectableStatuses } from "@/model/status/status-edit";
import type { Store } from "@/model/store/store";

import type { ActionResult } from "@/shared/action-result";

import { uploadCoverAction } from "../../add/actions";
import { changeStatusAction, setPlayedHoursAction, setScoreAction, updateCorrectionsAction } from "./actions";
import type { AbandonNoteFormInput } from "./game-schemas";
import { AdminSection } from "./admin-section";
import { CopiesSection, type SubscriptionLink } from "./copies-section";
import styles from "./page.module.css";

type GameScreenProps = Readonly<{
  game: LibraryGame;
  statusGroups: readonly StatusGroupView[];
  stores: readonly Store[];
  openCopyDialog: boolean;
  /** «Dónde comprarlo» y «Avisar si está repetido» (`06` design.md §1), debajo de las copias. */
  buy?: ReactNode;
  duplicateWarning?: ReactNode;
  /** El diario (`07` design.md §4), debajo del estado y el puntaje. */
  journal?: ReactNode;
  /** Las etiquetas, debajo del título, y la reseña, debajo del diario (`07` design.md §1). */
  tags?: ReactNode;
  review?: ReactNode;
  /** «Mostrar etiqueta del puntaje», de los ajustes de la cuenta. */
  showScoreLabel?: boolean;
  /** Las suscripciones activas y la acción para vincular las copias Suscripción (`09` design.md §7). */
  subscriptionLink?: SubscriptionLink;
  /**
   * Los motivos vigentes y la acción de «¿Por qué lo dejás?» (`07` design.md §7). Sin ellos, pasar a «Abandonado»
   * cierra la ventana como cualquier otro estado.
   */
  abandon?: Readonly<{ reasons: readonly Reason[]; note: NoteAbandon }>;
}>;

type NoteAbandon = (gameId: string, values: AbandonNoteFormInput) => Promise<ActionResult<void>>;

const NO_NOTE: NoteAbandon = async () => ({ ok: true, data: undefined });

function metaText(game: LibraryGame): string {
  return [game.year, game.developer].filter(Boolean).join(" · ");
}

export function GameScreen({
  game,
  statusGroups,
  stores,
  openCopyDialog,
  buy,
  duplicateWarning,
  journal,
  tags,
  review,
  showScoreLabel = false,
  subscriptionLink,
  abandon,
}: GameScreenProps) {
  const t = useTranslations("game");
  const { canSave } = useConnectivity();
  const [statusOpen, setStatusOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [playedOpen, setPlayedOpen] = useState(false);
  const savePlayed = useServerAction(setPlayedHoursAction);
  const changeStatus = useServerAction(changeStatusAction);
  const noteAbandon = useServerAction(abandon?.note ?? NO_NOTE);
  const [abandoning, setAbandoning] = useState(false);
  const setScore = useServerAction(setScoreAction);
  const saveCorrections = useServerAction(updateCorrectionsAction);
  const upload = useServerAction(uploadCoverAction);

  async function savePlayedHours(hours: number | null): Promise<void> {
    const result = await savePlayed.run(game.id, hours);

    if (result.ok) {
      setPlayedOpen(false);
    }
  }

  async function saveStatus(statusId: string, marks?: MarkChoice): Promise<void> {
    // Sin marcas la acción se llama como siempre: no cambia ninguna.
    const result = await (marks ? changeStatus.run(game.id, statusId, marks) : changeStatus.run(game.id, statusId));

    if (!result.ok) {
      return;
    }

    const target = statusGroups.flatMap(({ statuses }) => statuses).find(({ id }) => id === statusId);
    const asksWhy = abandon !== undefined && target !== undefined && isAbandoned(target) && statusId !== game.status.id;

    if (asksWhy) {
      noteAbandon.clearError();
      setAbandoning(true);
    } else {
      setStatusOpen(false);
    }
  }

  function closeStatus(open: boolean): void {
    setStatusOpen(open);

    if (!open) {
      setAbandoning(false);
    }
  }

  async function saveAbandonNote(values: AbandonFormValues): Promise<void> {
    const result = await noteAbandon.run(game.id, { reasonIds: [...values.reasonIds], note: values.note });

    if (result.ok) {
      closeStatus(false);
    }
  }

  async function saveEdit(values: EditGameValues): Promise<void> {
    const result = await saveCorrections.run(game.id, values);

    if (result.ok) {
      setEditOpen(false);
    }
  }

  async function uploadCover(file: File): Promise<string | undefined> {
    const formData = new FormData();
    formData.set("cover", file);
    const result = await upload.run(formData);

    return result.ok ? result.data : undefined;
  }

  return (
    <div className={styles.page}>
      <BackLink href="/library" label={t("back")} accessibleLabel={t("backLabel")} />

      <div className={styles.layout}>
        <div className={styles.aside}>
          <div className={styles.cover}>
            <GameCover title={game.title} coverUrl={effectiveCover(game)} year={game.year} variant="detail" />
          </div>
          <div className={styles.copies}>
            <CopiesSection
              gameId={game.id}
              gameTitle={game.title}
              copies={game.copies}
              stores={stores}
              openAddDialog={openCopyDialog}
              subscriptionLink={subscriptionLink}
            />
            {duplicateWarning}
            {buy}
          </div>
          <div className={styles.facts}>
            <GameFacts
              game={game}
              onEdit={() => setEditOpen(true)}
              onEditPlayed={() => setPlayedOpen(true)}
              disabled={!canSave}
            />
          </div>
        </div>

        <div className={styles.main}>
          <div className={styles.titles}>
            <h1 className={styles.title}>{game.title}</h1>
            <p className={styles.meta}>{metaText(game)}</p>
            {isManual(game) ? (
              <span className={styles.badgeWithHelp}>
                <span className={styles.badge}>{t("manual")}</span>
                <HelpTip help={HELP.manual} />
              </span>
            ) : null}
            <GameHeaderFacts
              game={game}
              onEdit={() => setEditOpen(true)}
              onEditPlayed={() => setPlayedOpen(true)}
              disabled={!canSave}
            />
            {tags}
          </div>

          <div className={styles.cards}>
            <div className={styles.status}>
              <StatusCard status={game.status} hundredPercent={game.hundredPercent ?? false} statusSince={game.statusSince}
                onChange={() => setStatusOpen(true)}
                disabled={!canSave}
              />
            </div>
            <div className={styles.score}>
              <ScoreControl
                score={game.score}
                showLabel={showScoreLabel}
                errorMessage={setScore.errorMessage}
                onSave={(score) => void setScore.run(game.id, score)}
                disabled={!canSave}
              />
            </div>
          </div>

          {journal ? <div className={styles.journal}>{journal}</div> : null}
          {review ? <div className={styles.review}>{review}</div> : null}

          <AdminSection game={game} onEdit={() => setEditOpen(true)} />
        </div>
      </div>

      {statusOpen ? (
        <StatusDialog
          open
          onOpenChange={closeStatus}
          title={game.title}
          current={game.status}
          groups={selectableStatuses(statusGroups, game.status.id)}
          endless={effectiveEndless(game)}
          hundredPercent={game.hundredPercent ?? false}
          pending={changeStatus.pending}
          errorMessage={changeStatus.errorMessage}
          onSave={(statusId, marks) => void saveStatus(statusId, marks)}
          abandonStep={
            abandoning && abandon
              ? {
                  reasons: abandon.reasons,
                  pending: noteAbandon.pending,
                  errorMessage: noteAbandon.errorMessage,
                  onSave: (values) => void saveAbandonNote(values),
                  onSkip: () => closeStatus(false),
                }
              : undefined
          }
        />
      ) : null}

      {playedOpen ? (
        <PlayedHoursDialog
          open
          onOpenChange={setPlayedOpen}
          manualPlayedMinutes={game.manualPlayedMinutes}
          pending={savePlayed.pending}
          errorMessage={savePlayed.errorMessage}
          onSave={(hours) => void savePlayedHours(hours)}
        />
      ) : null}

      {editOpen ? (
        <EditGameDialog
          open
          onOpenChange={setEditOpen}
          game={game}
          pending={saveCorrections.pending}
          errorMessage={saveCorrections.errorMessage}
          uploading={upload.pending}
          uploadError={upload.errorMessage}
          onUploadCover={uploadCover}
          onSave={(values) => void saveEdit(values)}
        />
      ) : null}
    </div>
  );
}
