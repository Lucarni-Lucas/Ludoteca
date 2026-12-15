import { z } from "zod";

import { NOTICE_DAY_FIELDS, NOTICE_TOGGLES } from "@/model/account/settings";

// Un endpoint real ronda los 200 caracteres; las claves, menos de 100.
const MAX_ENDPOINT_LENGTH = 2000;
const MAX_KEY_LENGTH = 200;

/** Lo que el navegador da al suscribirse. Que el servicio sea uno permitido lo decide el servicio, no el esquema. */
export const pushDeviceSchema = z.object({
  endpoint: z.url().max(MAX_ENDPOINT_LENGTH),
  p256dh: z.string().trim().min(1).max(MAX_KEY_LENGTH),
  auth: z.string().trim().min(1).max(MAX_KEY_LENGTH),
});

export const endpointSchema = z.url().max(MAX_ENDPOINT_LENGTH);

/** Los días llegan del campo como texto: «5», « 5 », o vacío, que no vale. */
export const noticeDaysSchema = z.object({
  field: z.enum(NOTICE_DAY_FIELDS),
  days: z.preprocess((value) => (typeof value === "string" ? value.trim() : value), z.coerce.number().refine(Number.isFinite)),
});

export const noticeToggleSchema = z.object({
  toggle: z.enum(NOTICE_TOGGLES),
  on: z.boolean(),
});
