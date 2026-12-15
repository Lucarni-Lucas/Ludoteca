import { z } from "zod";

import type { ValidationKey } from "@/i18n/messages";
import { MAX_REVIEW_LENGTH } from "@/model/game/review";
import { MAX_TAG_LENGTH } from "@/model/game/tags";
import { MAX_LOG_HOURS, MAX_LOG_NOTE_LENGTH, MINUTES_PER_HOUR } from "@/model/journal/journal-entry";
import { blankToNull, DATE_PATTERN, MAX_PRICE, toCurrency, toPrice } from "@/shared/form-values";

/** El interruptor «Avisar si está repetido» de la ficha (`06` design.md §10). */
export const duplicateWarningSchema = z.object({ gameId: z.uuid(), on: z.boolean() });

const MAX_URL_LENGTH = 2000;
const MAX_STORE_NAME_LENGTH = 200;
const CURRENCY_CODE = /^[A-Z]{3}$/;
const HTTP_LINK = /^https?:\/\//i;

/** Lo que manda el diálogo de «Dónde comprarlo»: solo la tienda es obligatoria (`06` design.md §14). */
export const priceSeenSchema = z
  .object({
    storeId: z.preprocess(blankToNull, z.uuid().nullable()),
    otherStoreName: z.preprocess(blankToNull, z.string().trim().max(MAX_STORE_NAME_LENGTH).nullable()),
    url: z.preprocess(blankToNull, z.string().trim().max(MAX_URL_LENGTH).regex(HTTP_LINK).pipe(z.url()).nullable()),
    price: z.preprocess(toPrice, z.number().min(0).max(MAX_PRICE).nullable()),
    currency: z.preprocess(toCurrency, z.string().regex(CURRENCY_CODE).nullable()),
    seenOn: z.preprocess(blankToNull, z.string().regex(DATE_PATTERN).nullable()),
  })
  .refine((value) => value.storeId !== null || value.otherStoreName !== null, { error: "storeRequired" });

export type PriceSeenFormInput = z.input<typeof priceSeenSchema>;

const LOG_DURATION: ValidationKey = "logDuration";
const LOG_NOTE_TOO_LONG: ValidationKey = "logNoteTooLong";

/** Los campos «h» y «min» llegan como texto del formulario o como número; vacío es «sin tiempo». */
function toWholeNumber(value: unknown): unknown {
  const blank = blankToNull(value);
  return typeof blank === "string" ? Number(blank.trim()) : blank;
}

function durationField(max: number) {
  const error = LOG_DURATION;
  return z.preprocess(toWholeNumber, z.number({ error }).int({ error }).min(0, { error }).max(max, { error }).nullable());
}

/** Lo que manda «Anotar en el diario» (07 design.md §12). Que haya tiempo o texto lo exige el modelo. */
export const journalEntrySchema = z.object({
  occurredOn: z.preprocess(blankToNull, z.string().regex(DATE_PATTERN).nullable()),
  hours: durationField(MAX_LOG_HOURS),
  minutes: durationField(MINUTES_PER_HOUR - 1),
  note: z.preprocess(blankToNull, z.string().trim().max(MAX_LOG_NOTE_LENGTH, { error: LOG_NOTE_TOO_LONG }).nullable()),
});

export type JournalEntryFormInput = z.input<typeof journalEntrySchema>;

const MAX_ABANDON_REASONS = 20;

/** «¿Por qué lo dejás?»: los motivos elegidos y la nota, los dos opcionales (07 design.md §12). */
export const abandonNoteSchema = z.object({
  reasonIds: z.array(z.uuid()).max(MAX_ABANDON_REASONS),
  note: z.preprocess(blankToNull, z.string().trim().max(MAX_LOG_NOTE_LENGTH, { error: LOG_NOTE_TOO_LONG }).nullable()),
});

export type AbandonNoteFormInput = z.input<typeof abandonNoteSchema>;

const TAG_TOO_LONG: ValidationKey = "tagTooLong";

export const reviewSchema = z.preprocess(
  blankToNull,
  z.string().trim().max(MAX_REVIEW_LENGTH, { error: "reviewTooLong" satisfies ValidationKey }).nullable(),
);

export const tagSchema = z
  .string({ error: TAG_TOO_LONG })
  .trim()
  .min(1, { error: TAG_TOO_LONG })
  .max(MAX_TAG_LENGTH, { error: TAG_TOO_LONG });
