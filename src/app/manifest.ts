import type { MetadataRoute } from "next";

import { DEFAULT_SIGNED_IN_PATH } from "@/model/account/next-path";

import { APP_NAME } from "@/shared/app-name";

import { APP_ICONS, ICON_CONTENT_TYPE, THEME_BACKGROUND } from "./app-icon";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: APP_NAME,
    short_name: APP_NAME,
    start_url: DEFAULT_SIGNED_IN_PATH,
    display: "standalone",
    background_color: THEME_BACKGROUND,
    theme_color: THEME_BACKGROUND,
    icons: APP_ICONS.map(({ id, size, maskable }) => ({
      src: `/icon/${id}`,
      sizes: `${size}x${size}`,
      type: ICON_CONTENT_TYPE,
      purpose: maskable ? "maskable" : "any",
    })),
  };
}
