import { ImageResponse } from "next/og";

import { TukitecaIcon } from "@/components/art/TukitecaIcon";

// El manifest y los íconos no leen variables de CSS: estos valores salen de src/styles/tokens.css.
/** `--bg` */
export const THEME_BACKGROUND = "#0f1213";
/** `--accent`: el fondo del cofre, que llena el ícono «maskable» y el de iPhone. */
const ICON_BACKGROUND = "#c8f25a";

/**
 * Parte del ícono que ocupa el cofre en el «maskable» y en el de iPhone: Android recorta hasta un círculo del 80 % e
 * iPhone pinta de negro lo transparente, así que van sobre lima entero con el dibujo adentro (10a design.md §10).
 */
const FILLED_ICON_SHARE = 0.78;

export const ICON_CONTENT_TYPE = "image/png";

export type AppIconId = "192" | "512" | "maskable";

export const APP_ICONS: readonly Readonly<{ id: AppIconId; size: number; maskable: boolean }>[] = [
  { id: "192", size: 192, maskable: false },
  { id: "512", size: 512, maskable: false },
  { id: "maskable", size: 512, maskable: true },
];

export const APPLE_ICON_SIZE = 180;

/** El cofre tal cual, con sus esquinas redondeadas y transparentes: los íconos «any» y la pestaña del navegador. */
export function renderAppIcon(size: number): ImageResponse {
  return new ImageResponse(<TukitecaIcon size={size} />, { width: size, height: size });
}

/** El cofre sobre lima entero, para los sistemas que recortan su propia forma: el «maskable» y el de iPhone. */
export function renderFilledAppIcon(size: number): ImageResponse {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: ICON_BACKGROUND,
      }}
    >
      <TukitecaIcon size={Math.round(size * FILLED_ICON_SHARE)} />
    </div>,
    { width: size, height: size },
  );
}
