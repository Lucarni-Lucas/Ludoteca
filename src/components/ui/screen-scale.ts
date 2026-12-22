import { BASE_FONT_SIZE } from "./icon-size";

/** Cuántas veces más grande que en el diseño se ve todo en esta pantalla: 1 hasta 1536 px de ancho (`globals.css`). */
export function screenScale(): number {
  const rootSize = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
  return rootSize > 0 ? rootSize / BASE_FONT_SIZE : 1;
}
