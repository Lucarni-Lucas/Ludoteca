import { DEFAULT_SIGNED_IN_PATH } from "@/model/account/next-path";

const LOGIN_PATH = "/login";
const AUTH_CALLBACK_PATH = "/auth/callback";
/**
 * El cron de Vercel llama sin sesión y no sigue redirecciones: pasa sin sesión y la ruta exige `CRON_SECRET`.
 * Va la ruta exacta, no un prefijo, para que ninguna otra quede abierta (`05` design.md §15).
 */
export const CRON_PATHS: readonly string[] = ["/api/cron/steam-sync", "/api/cron/notices", "/api/cron/epic-free"];

/**
 * El navegador pide el manifest y los íconos sin cookies, y el service worker se registra y guarda
 * `/offline` también desde `/login`. Ninguna lee datos del usuario; van exactas, como el cron (`08` design.md §2).
 */
export const PWA_PATHS: readonly string[] = [
  "/serwist/sw.js",
  "/manifest.webmanifest",
  "/offline",
  "/icon/192",
  "/icon/512",
  "/icon/maskable",
  "/apple-icon",
];

export type AccessRequest = Readonly<{
  pathname: string;
  search: string;
  hasSession: boolean;
}>;

export type AccessDecision = Readonly<{ action: "allow" }> | Readonly<{ action: "redirect"; location: string }>;

const ALLOW: AccessDecision = { action: "allow" };

function loginRedirect(pathname: string, search: string): AccessDecision {
  const next = encodeURIComponent(`${pathname}${search}`);
  return { action: "redirect", location: `${LOGIN_PATH}?next=${next}` };
}

export function resolveAccess({ pathname, search, hasSession }: AccessRequest): AccessDecision {
  if (pathname === AUTH_CALLBACK_PATH || CRON_PATHS.includes(pathname) || PWA_PATHS.includes(pathname)) {
    return ALLOW;
  }

  if (pathname === LOGIN_PATH) {
    return hasSession ? { action: "redirect", location: DEFAULT_SIGNED_IN_PATH } : ALLOW;
  }

  return hasSession ? ALLOW : loginRedirect(pathname, search);
}
