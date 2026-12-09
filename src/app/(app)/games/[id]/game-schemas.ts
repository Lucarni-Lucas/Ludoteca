import { z } from "zod";

/** El interruptor «Avisar si está repetido» de la ficha (`06` design.md §10). */
export const duplicateWarningSchema = z.object({ gameId: z.uuid(), on: z.boolean() });

const MAX_URL_LENGTH = 2000;
const MAX_STORE_NAME_LENGTH = 200;
/** 14 dígitos con 2 decimales, como la columna: alcanza para precios en pesos con inflación. */
const MAX_PRICE = 999_999_999_999.99;
const CURRENCY_CODE = /^[A-Z]{3}$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const HTTP_LINK = /^https?:\/\//i;

function blankToNull(value: unknown): unknown {
  return typeof value === "string" && value.trim() === "" ? null : value;
}

/** «19,99» y «19.99» son lo mismo; vacío es «sin precio». */
function toPrice(value: unknown): unknown {
  const blank = blankToNull(value);
  return typeof blank === "string" ? Number(blank.trim().replace(",", ".")) : blank;
}

/** La moneda se normaliza a mayúsculas; el modelo vuelve a verificar el formato (`06` design.md §12). */
function toCurrency(value: unknown): unknown {
  const blank = blankToNull(value);
  return typeof blank === "string" ? blank.trim().toUpperCase() : blank;
}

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
