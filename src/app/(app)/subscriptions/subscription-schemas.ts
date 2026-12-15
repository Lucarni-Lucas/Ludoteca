import { z } from "zod";

import { MAX_SUBSCRIPTION_DESCRIPTION_LENGTH, MAX_SUBSCRIPTION_NAME_LENGTH } from "@/model/subscription/subscription";
import { blankToNull, DATE_PATTERN, MAX_PRICE, toCurrency, toPrice } from "@/shared/form-values";

// Cuántas copias se vinculan de una vez: más que esto no es de una persona.
const MAX_LINKED_COPIES = 500;

const date = z.string().regex(DATE_PATTERN);
const name = z.string().trim().max(MAX_SUBSCRIPTION_NAME_LENGTH);
const price = z.preprocess(toPrice, z.number().min(0).max(MAX_PRICE).nullable());
const currency = z.preprocess(toCurrency, z.string());

/** Agregar: las dos clases, cada una con sus campos (`09` design.md §5). Lo demás lo valida el modelo. */
export const subscriptionInputSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("renewing"), name, price, currency, periodMonths: z.coerce.number().int(), nextChargeOn: date }),
  z.object({
    kind: z.literal("prepaid"),
    name,
    description: z.preprocess(blankToNull, z.string().trim().max(MAX_SUBSCRIPTION_DESCRIPTION_LENGTH).nullable()),
    startedOn: date,
    expiresOn: date,
  }),
]);

/** Editar: como agregar, pero sin precio, que se cambia en la lista. */
export const subscriptionEditSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("renewing"), name, currency, periodMonths: z.coerce.number().int(), nextChargeOn: date }),
  subscriptionInputSchema.options[1],
]);

export const subscriptionIdSchema = z.uuid();

export const priceSchema = price;

export const reactivationSchema = z.preprocess(blankToNull, date.nullable());

export const linkCopiesSchema = z.array(z.uuid()).min(1).max(MAX_LINKED_COPIES);

export type SubscriptionFormInput = z.input<typeof subscriptionInputSchema>;
export type SubscriptionEditFormInput = z.input<typeof subscriptionEditSchema>;
