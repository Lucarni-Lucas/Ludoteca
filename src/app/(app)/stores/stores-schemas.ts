import { z } from "zod";

import { LOST_REASONS } from "@/model/copy/copy";

/** Una salida de la familia con más copias que esto no es de una persona: alcanza con holgura (`05` design.md §16). */
export const MAX_FAMILY_UNDO_IDS = 500;

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function blankToNull(value: unknown): unknown {
  return typeof value === "string" && value.trim() === "" ? null : value;
}

export const copyIdsSchema = z.array(z.uuid()).min(1).max(MAX_FAMILY_UNDO_IDS);

/** «Marcar «Ya no lo tengo»» desde el aviso de Steam: lo mismo que pide la ficha. */
export const markLostSchema = z.object({
  copyId: z.uuid(),
  reason: z.enum(LOST_REASONS),
  lostAt: z.preprocess(blankToNull, z.string().regex(DATE_PATTERN).nullable()),
});
