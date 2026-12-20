import { SerwistProvider } from "@serwist/turbopack/react";
import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { InstallPromptProvider } from "@/hooks/use-install-app";
import { htmlLang } from "@/model/account/locale";

import "@/styles/globals.css";

import { APP_NAME, THEME_BACKGROUND } from "./app-icon";

const bodyFont = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body-face",
});

const headingFont = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-heading-face",
});

const monoFont = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500"],
  variable: "--font-mono-face",
});

// El service worker vive en /serwist/sw.js y su ruta lo sirve con alcance "/" (design.md §4).
const SERVICE_WORKER_URL = "/serwist/sw.js";
// En next dev la primera compilación de una página pasa el tiempo máximo y no hay /offline guardado.
const SERVICE_WORKER_DISABLED = process.env.NODE_ENV === "development";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("common");

  return {
    title: APP_NAME,
    description: t("description"),
    // Safari en iPhone no lee el manifest: sin esto, la app agregada a inicio abre con la barra del navegador.
    appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: "black" },
  };
}

// Siempre oscura hasta el tema claro (10d): también los controles nativos con el sistema en modo claro.
export const viewport: Viewport = { themeColor: THEME_BACKGROUND, colorScheme: "dark" };

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const locale = await getLocale();

  return (
    <html lang={htmlLang(locale)} className={`${bodyFont.variable} ${headingFont.variable} ${monoFont.variable}`}>
      <body>
        {/* Sin guardar cada URL navegada (HTML con datos del usuario) ni recargar con «online» (borraría lo escrito). */}
        <SerwistProvider
          swUrl={SERVICE_WORKER_URL}
          disable={SERVICE_WORKER_DISABLED}
          cacheOnNavigation={false}
          reloadOnOnline={false}
        >
          {/* Guarda el pedido de instalación del navegador desde la primera pantalla, para ofrecerlo en Ajustes. */}
          <InstallPromptProvider>
            {/* Hereda el idioma y el catálogo de src/i18n/request.ts. */}
            <NextIntlClientProvider>{children}</NextIntlClientProvider>
          </InstallPromptProvider>
        </SerwistProvider>
      </body>
    </html>
  );
}
