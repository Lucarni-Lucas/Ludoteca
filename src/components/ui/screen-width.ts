/** El corte único de la app: desde acá, los menús; antes, las hojas (`10a` design.md). */
const WIDE_SCREEN_QUERY = "(min-width: 1024px)";

/** Se pregunta al tocar, no al dibujar: así el servidor y el navegador dibujan lo mismo (`10b1` design.md §5). */
export function isWideScreen(): boolean {
  return window.matchMedia?.(WIDE_SCREEN_QUERY).matches ?? true;
}
