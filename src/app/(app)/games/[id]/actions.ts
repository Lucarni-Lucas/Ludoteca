"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import type { ValidationKey } from "@/i18n/messages";
import { COPY_KINDS, LOST_REASONS, type LostReason } from "@/model/copy/copy";
import type { AddCopyResult } from "@/model/copy/owned-warning";
import { GameNotFoundError } from "@/model/game/errors";
import { toCorrections } from "@/model/game/library-game";
import { requireSessionUser } from "@/security/session";
import { getCopyAddingService, getCopyService } from "@/service/copy/instance";
import { getLibraryService, getPlayedHoursService, getReviewService, getTagService } from "@/service/game/instance";
import type { ReviewChange } from "@/service/game/review-service";
import { getJournalService } from "@/service/journal/instance";
import { type ActionFailure, type ActionResult, toActionResult } from "@/shared/action-result";
import { parseInput } from "@/shared/parse-input";

import { httpsUrlSchema, PLAYED_HOURS_INVALID } from "../../add/manual-game-schema";
import {
  type AbandonNoteFormInput,
  abandonNoteSchema,
  type JournalEntryFormInput,
  journalEntrySchema,
  reviewSchema,
  tagSchema,
} from "./game-schemas";

const MAX_HOURS = 99_999.9;
const MAX_TEXT_LENGTH = 200;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const idSchema = z.uuid();
const statusIdSchema = z.uuid();
// El aviso de «Sin fin» y la casilla «Lo completé al 100%» (`04` design.md §22).
const marksSchema = z.object({ acceptEndless: z.boolean().optional(), hundredPercent: z.boolean().optional() }).optional();
const scoreSchema = z.number().nullable();
const STORE_REQUIRED: ValidationKey = "storeRequired";

const playedHoursSchema = z.number({ error: PLAYED_HOURS_INVALID }).nullable();

function blankToNull(value: unknown): unknown {
  return typeof value === "string" && value.trim() === "" ? null : value;
}

const optionalDate = z.preprocess(blankToNull, z.string().regex(DATE_PATTERN).nullable());

const addCopySchema = z
  .object({
    storeId: z.preprocess(blankToNull, z.uuid().nullable()),
    otherStoreName: z.preprocess(blankToNull, z.string().trim().max(MAX_TEXT_LENGTH).nullable()),
    kind: z.enum(COPY_KINDS),
    acquiredOn: optionalDate,
    familyOwner: z.preprocess(blankToNull, z.string().trim().max(MAX_TEXT_LENGTH).nullable()),
    // Sin tope acá: lo pone el modelo, con el mensaje que pide la spec.
    kindDetail: z.preprocess(blankToNull, z.string().trim().nullable().optional()),
    // Solo en una copia Suscripción: el servicio comprueba que sea del usuario y esté activa (`09` design.md §7).
    subscriptionId: z.preprocess(blankToNull, z.uuid().nullable().optional()),
    // «Sí, agregarla» después de «Ya tenés … ¿Lo agregás igual?» (`09` design.md §12).
    confirmed: z.boolean().optional(),
  })
  .refine((copy) => copy.storeId !== null || copy.otherStoreName !== null, { error: STORE_REQUIRED });

const correctionsSchema = z.object({
  estimatedHours: z.preprocess(blankToNull, z.coerce.number().min(0).max(MAX_HOURS).nullable()),
  endless: z.boolean(),
  coverUrl: httpsUrlSchema,
  hundredPercent: z.boolean().optional(),
});

export type AddCopyFormValues = z.input<typeof addCopySchema>;
export type CorrectionsFormValues = z.input<typeof correctionsSchema>;
export type StatusMarksInput = z.input<typeof marksSchema>;

function refreshGame(gameId: string): void {
  revalidatePath(`/games/${gameId}`);
  revalidatePath("/library");
}

/** Toda acción de la ficha valida el id, llama al servicio con el usuario de la sesión y refresca la pantalla. */
async function runGameAction<T>(
  gameId: string,
  action: (userId: string, id: string) => Promise<T>,
): Promise<ActionResult<T>> {
  const user = await requireSessionUser();

  return toActionResult(async () => {
    const result = await action(user.id, parseInput(idSchema, gameId));

    refreshGame(gameId);
    return result;
  });
}

export async function changeStatusAction(gameId: string, statusId: string, marks?: StatusMarksInput): Promise<ActionResult<void>> {
  return runGameAction(gameId, (userId, id) =>
    getLibraryService().changeStatus(userId, id, parseInput(statusIdSchema, statusId), parseInput(marksSchema, marks)),
  );
}

export async function setScoreAction(gameId: string, score: number | null): Promise<ActionResult<number | null>> {
  const user = await requireSessionUser();

  // Solo refresca la biblioteca: el control de la ficha ya muestra el valor y no debe saltar mientras se usa.
  return toActionResult(async () => {
    const saved = await getLibraryService().setScore(
      user.id,
      parseInput(idSchema, gameId),
      parseInput(scoreSchema, score),
    );

    revalidatePath("/library");
    return saved;
  });
}

export async function setPlayedHoursAction(gameId: string, hours: number | null): Promise<ActionResult<number | null>> {
  return runGameAction(gameId, (userId, id) =>
    getPlayedHoursService().setPlayedHours(userId, id, parseInput(playedHoursSchema, hours)),
  );
}

/** Agregar una copia a mano: si el juego ya es propio y el aviso está prendido, primero pregunta. */
export async function addCopyAction(gameId: string, values: AddCopyFormValues): Promise<ActionResult<AddCopyResult>> {
  return runGameAction(gameId, (userId, id) => {
    const input = parseInput(addCopySchema, values);
    const store = input.otherStoreName ? { otherName: input.otherStoreName } : { storeId: input.storeId ?? "" };

    return getCopyAddingService().addCopy(
      userId,
      id,
      {
        store,
        kind: input.kind,
        acquiredOn: input.acquiredOn,
        familyOwner: input.familyOwner,
        kindDetail: input.kindDetail,
        ...(input.subscriptionId ? { subscriptionId: input.subscriptionId } : {}),
      },
      input.confirmed === true,
    );
  });
}

export async function markCopyLostAction(
  gameId: string,
  copyId: string,
  reason: LostReason,
  lostAt: string,
): Promise<ActionResult<void>> {
  return runGameAction(gameId, (userId) =>
    getCopyService().markLost(
      userId,
      parseInput(idSchema, copyId),
      parseInput(z.enum(LOST_REASONS), reason),
      parseInput(optionalDate, lostAt),
    ),
  );
}

export async function recoverCopyAction(gameId: string, copyId: string): Promise<ActionResult<void>> {
  return runGameAction(gameId, (userId) => getCopyService().recover(userId, parseInput(idSchema, copyId)));
}

export async function removeCopyAction(gameId: string, copyId: string): Promise<ActionResult<void>> {
  return runGameAction(gameId, (userId) => getCopyService().remove(userId, parseInput(idSchema, copyId)));
}

export async function updateCorrectionsAction(
  gameId: string,
  values: CorrectionsFormValues,
): Promise<ActionResult<void>> {
  return runGameAction(gameId, async (userId, id) => {
    const input = parseInput(correctionsSchema, values);
    const game = await getLibraryService().findGame(userId, id);

    if (!game) {
      throw new GameNotFoundError();
    }

    await getLibraryService().updateCorrections(userId, id, toCorrections(game, input));
  });
}

export async function refreshFromIgdbAction(gameId: string): Promise<ActionResult<void>> {
  return runGameAction(gameId, (userId, id) => getLibraryService().refreshFromIgdb(userId, id));
}

export async function linkToIgdbAction(gameId: string, igdbId: number): Promise<ActionResult<void>> {
  return runGameAction(gameId, (userId, id) =>
    getLibraryService().linkToIgdb(userId, id, parseInput(z.number().int().positive(), igdbId)),
  );
}

export async function setGameHiddenAction(gameId: string, hidden: boolean): Promise<ActionResult<void>> {
  return runGameAction(gameId, (userId, id) =>
    getLibraryService().setHidden(userId, [id], parseInput(z.boolean(), hidden)),
  );
}

export async function addJournalEntryAction(gameId: string, values: JournalEntryFormInput): Promise<ActionResult<void>> {
  return runGameAction(gameId, (userId, id) =>
    getJournalService().addEntry(userId, id, parseInput(journalEntrySchema, values)),
  );
}

export async function updateJournalEntryAction(
  gameId: string,
  entryId: string,
  values: JournalEntryFormInput,
): Promise<ActionResult<void>> {
  return runGameAction(gameId, (userId) =>
    getJournalService().updateEntry(userId, parseInput(idSchema, entryId), parseInput(journalEntrySchema, values)),
  );
}

export async function removeJournalEntryAction(gameId: string, entryId: string): Promise<ActionResult<void>> {
  return runGameAction(gameId, (userId) => getJournalService().removeEntry(userId, parseInput(idSchema, entryId)));
}

/** Lo que se anota al pasar a «Abandonado», después de guardar el estado (`07` design.md §7). */
export async function noteAbandonAction(gameId: string, values: AbandonNoteFormInput): Promise<ActionResult<void>> {
  return runGameAction(gameId, (userId, id) => getJournalService().noteAbandon(userId, id, parseInput(abandonNoteSchema, values)));
}

export async function saveReviewAction(gameId: string, text: string): Promise<ActionResult<ReviewChange>> {
  return runGameAction(gameId, (userId, id) => getReviewService().saveReview(userId, id, parseInput(reviewSchema, text)));
}

export async function addTagAction(gameId: string, name: string): Promise<ActionResult<readonly string[]>> {
  return runGameAction(gameId, (userId, id) => getTagService().addTag(userId, id, parseInput(tagSchema, name)));
}

export async function removeTagAction(gameId: string, name: string): Promise<ActionResult<readonly string[]>> {
  return runGameAction(gameId, (userId, id) => getTagService().removeTag(userId, id, parseInput(tagSchema, name)));
}

export async function removeFromLibraryAction(gameId: string): Promise<ActionFailure> {
  const user = await requireSessionUser();

  const result = await toActionResult(() =>
    getLibraryService().removeFromLibrary(user.id, parseInput(idSchema, gameId)),
  );

  if (result.ok) {
    revalidatePath("/library");
    redirect("/library");
  }

  return result;
}
