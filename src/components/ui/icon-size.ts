import type { CSSProperties } from "react";

/** El tamaño de letra de la raíz con el que se dibujaron las pantallas: 1 rem = 16 px. */
export const BASE_FONT_SIZE = 16;

type IconSize = Readonly<{ width: number; height: number; "data-icon": true; style: CSSProperties }>;

type IconStyle = CSSProperties & Record<"--icon-size", string>;

/**
 * El tamaño de un dibujo en px del diseño, que crece con la pantalla (`10b1` design.md §13). Los atributos quedan en px
 * porque no todos los navegadores aceptan rem ahí; `globals.css` los pisa con `--icon-size`, con una regla sin peso
 * para que un módulo pueda darle otro tamaño.
 */
export function iconSize(size: number): IconSize {
  const style: IconStyle = { "--icon-size": `${size / BASE_FONT_SIZE}rem` };
  return { width: size, height: size, "data-icon": true, style };
}
