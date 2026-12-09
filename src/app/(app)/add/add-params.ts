/** Lo que manda «¿Lo tengo?» a «Agregar juego»: el texto buscado y si arranca con una copia (`06` design.md §9). */
export type AddSearchParams = Promise<Record<string, string | string[] | undefined>>;

const NEW_COPY = "new";

export function textParam(params: Awaited<AddSearchParams>, name: string): string {
  const value = params[name];
  return typeof value === "string" ? value : "";
}

export function startsWithCopy(params: Awaited<AddSearchParams>): boolean {
  return textParam(params, "copy") === NEW_COPY;
}
