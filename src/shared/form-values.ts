// Cómo llegan los campos de un formulario: texto, a veces vacío. Lo usan los esquemas de Zod de las acciones.

/** 14 dígitos con 2 decimales, como las columnas de precio: alcanza para precios en pesos con inflación. */
export const MAX_PRICE = 999_999_999_999.99;
export const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function blankToNull(value: unknown): unknown {
  return typeof value === "string" && value.trim() === "" ? null : value;
}

/** «19,99» y «19.99» son lo mismo; vacío es «sin precio». */
export function toPrice(value: unknown): unknown {
  const blank = blankToNull(value);
  return typeof blank === "string" ? Number(blank.trim().replace(",", ".")) : blank;
}

/** La moneda se normaliza a mayúsculas; el modelo vuelve a verificar el formato (`06` design.md §12). */
export function toCurrency(value: unknown): unknown {
  const blank = blankToNull(value);
  return typeof blank === "string" ? blank.trim().toUpperCase() : blank;
}
