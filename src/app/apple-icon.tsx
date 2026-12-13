import { APPLE_ICON_SIZE, ICON_CONTENT_TYPE, renderAppIcon } from "./app-icon";

// Safari en iPhone no usa los íconos del manifest: toma este para «Agregar a inicio».
export const size = { width: APPLE_ICON_SIZE, height: APPLE_ICON_SIZE };
export const contentType = ICON_CONTENT_TYPE;

export default function AppleIcon() {
  return renderAppIcon(APPLE_ICON_SIZE);
}
