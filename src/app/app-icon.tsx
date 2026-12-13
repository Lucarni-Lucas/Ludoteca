import { ImageResponse } from "next/og";

import { LogoIcon } from "@/components/layout/icons";

// El manifest y los íconos no leen variables de CSS: estos valores salen de src/styles/tokens.css.
/** `--color-bg` */
export const THEME_BACKGROUND = "#0e1014";
/** `--color-accent` */
const LOGO_COLOR = "#c8f25a";

export const APP_NAME = "Ludoteca";

/** Parte del ícono que ocupa el logo. El «maskable» deja más margen: el sistema recorta hasta un círculo del 80 %. */
const LOGO_SHARE = 0.6;
const MASKABLE_LOGO_SHARE = 0.45;

export const ICON_CONTENT_TYPE = "image/png";

export type AppIconId = "192" | "512" | "maskable";

export const APP_ICONS: readonly Readonly<{ id: AppIconId; size: number; maskable: boolean }>[] = [
  { id: "192", size: 192, maskable: false },
  { id: "512", size: 512, maskable: false },
  { id: "maskable", size: 512, maskable: true },
];

export const APPLE_ICON_SIZE = 180;

/** El logo de la app sobre el fondo del tema, del tamaño pedido. */
export function renderAppIcon(size: number, maskable = false): ImageResponse {
  const logoSize = Math.round(size * (maskable ? MASKABLE_LOGO_SHARE : LOGO_SHARE));

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: THEME_BACKGROUND,
        color: LOGO_COLOR,
      }}
    >
      <LogoIcon size={logoSize} />
    </div>,
    { width: size, height: size },
  );
}
