import { APP_ICONS, ICON_CONTENT_TYPE, renderAppIcon, renderFilledAppIcon } from "./app-icon";

// Se sirven en /icon/<id>: el manifest los nombra y resolveAccess los deja pasar sin sesión.
export function generateImageMetadata() {
  return APP_ICONS.map(({ id, size }) => ({ id, size: { width: size, height: size }, contentType: ICON_CONTENT_TYPE }));
}

export default async function Icon({ id }: Readonly<{ id: Promise<string> }>) {
  const iconId = await id;
  const icon = APP_ICONS.find((candidate) => candidate.id === iconId) ?? APP_ICONS[0];

  return icon.maskable ? renderFilledAppIcon(icon.size) : renderAppIcon(icon.size);
}
