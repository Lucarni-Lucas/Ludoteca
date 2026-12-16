import { z } from "zod";

import { logger } from "@/shared/logger";

// Supavisor reparte estas conexiones: una pantalla trabada no deja sin lugar al resto (design.md §17).
const DEFAULT_DATABASE_POOL_MAX = 10;

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
});

const serverEnvSchema = z.object({
  DATABASE_URL: z.url(),
  DATABASE_POOL_MAX: z.coerce.number().int().positive().default(DEFAULT_DATABASE_POOL_MAX),
});

const DEFAULT_IGDB_API_URL = "https://api.igdb.com/v4";
const DEFAULT_TWITCH_TOKEN_URL = "https://id.twitch.tv/oauth2/token";

// Van aparte de serverEnvSchema: sin estas credenciales, la biblioteca tiene que seguir andando.
const igdbEnvSchema = z.object({
  TWITCH_CLIENT_ID: z.string().min(1),
  TWITCH_CLIENT_SECRET: z.string().min(1),
  IGDB_API_URL: z.url().default(DEFAULT_IGDB_API_URL),
  TWITCH_TOKEN_URL: z.url().default(DEFAULT_TWITCH_TOKEN_URL),
});

const DEFAULT_STEAM_API_URL = "https://api.steampowered.com";

// Aparte, como IGDB: sin la clave de Steam, el resto de la app y las otras fuentes de importación andan.
const steamEnvSchema = z.object({
  STEAM_API_KEY: z.string().min(1),
  STEAM_API_URL: z.url().default(DEFAULT_STEAM_API_URL),
});

// Aparte, como Steam: sin el secreto, el cron responde 401 y el resto de la app anda (design.md §15).
const cronEnvSchema = z.object({
  CRON_SECRET: z.string().min(1),
});

// Los servicios de notificaciones de Chrome, Firefox, Safari y Edge: el servidor no manda a ningún otro host.
const DEFAULT_WEB_PUSH_ALLOWED_HOSTS = "fcm.googleapis.com,push.services.mozilla.com,push.apple.com,notify.windows.com";

function hostList(value: string): readonly string[] {
  return value
    .split(",")
    .map((host) => host.trim().toLowerCase())
    .filter((host) => host !== "");
}

// Al pegar una clave en Vercel es fácil arrastrar comillas o un espacio, y el navegador la rechaza sin decir por qué.
const VAPID_KEY_PATTERN = /^[^\s"'`“”‘’]+$/;
const VAPID_KEY_PROBLEM = "tiene comillas o espacios: cargá solo la clave, tal como la imprime web-push";

// Vacía, solo dice que falta: no sigue a decir que tiene comillas.
const vapidKey = z.string().min(1, { abort: true }).regex(VAPID_KEY_PATTERN, VAPID_KEY_PROBLEM);

// Aparte, como Steam: sin las claves VAPID, la app anda y los avisos dicen que no están configurados (`09` §14).
const webPushEnvSchema = z.object({
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: vapidKey,
  VAPID_PRIVATE_KEY: vapidKey,
  // El protocolo pide un contacto: un mailto o una dirección https (`09` design.md §10).
  VAPID_SUBJECT: z.string().regex(/^(mailto:|https:\/\/)\S+$/),
  WEB_PUSH_ALLOWED_HOSTS: z.string().default(DEFAULT_WEB_PUSH_ALLOWED_HOSTS).transform(hostList),
});

const DEFAULT_EPIC_FREE_GAMES_URL = "https://store-site-backend-static-ipv4.ak.epicgames.com/freeGamesPromotions";

// La dirección es pública y no oficial: va en una variable para cambiarla sin tocar código, y la pisan los e2e.
const epicEnvSchema = z.object({
  EPIC_FREE_GAMES_URL: z.url().default(DEFAULT_EPIC_FREE_GAMES_URL),
});

/** Las variables de Web Push y de Epic: los e2e tienen que definirlas todas (`09` design.md §14). */
export const WEB_PUSH_ENV_KEYS: readonly string[] = Object.keys(webPushEnvSchema.shape);
export const EPIC_ENV_KEYS: readonly string[] = Object.keys(epicEnvSchema.shape);

const storageEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  SUPABASE_SECRET_KEY: z.string().min(1),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;
export type IgdbEnv = z.infer<typeof igdbEnvSchema>;
export type StorageEnv = z.infer<typeof storageEnvSchema>;
export type SteamEnv = z.infer<typeof steamEnvSchema>;
export type CronEnv = z.infer<typeof cronEnvSchema>;
export type WebPushEnv = z.infer<typeof webPushEnvSchema>;
export type EpicEnv = z.infer<typeof epicEnvSchema>;

type EnvSource = Readonly<Record<string, string | undefined>>;

function describeIssues(error: z.ZodError): string {
  return error.issues.map((issue) => issue.path.join(".")).join(", ");
}

function parseEnv<T>(schema: z.ZodType<T>, source: EnvSource): T {
  const parsed = schema.safeParse(source);
  if (!parsed.success) {
    throw new Error(`Variables de entorno inválidas o faltantes: ${describeIssues(parsed.error)}`);
  }
  return parsed.data;
}

export function parsePublicEnv(source: EnvSource): PublicEnv {
  return parseEnv(publicEnvSchema, source);
}

export function parseServerEnv(source: EnvSource): ServerEnv {
  return parseEnv(serverEnvSchema, source);
}

export function parseIgdbEnv(source: EnvSource): IgdbEnv {
  return parseEnv(igdbEnvSchema, source);
}

export function parseStorageEnv(source: EnvSource): StorageEnv {
  return parseEnv(storageEnvSchema, source);
}

export function parseSteamEnv(source: EnvSource): SteamEnv {
  return parseEnv(steamEnvSchema, source);
}

export function parseCronEnv(source: EnvSource): CronEnv {
  return parseEnv(cronEnvSchema, source);
}

export function parseWebPushEnv(source: EnvSource): WebPushEnv {
  return parseEnv(webPushEnvSchema, source);
}

export function parseEpicEnv(source: EnvSource): EpicEnv {
  return parseEnv(epicEnvSchema, source);
}

let cachedPublicEnv: PublicEnv | undefined;
let cachedServerEnv: ServerEnv | undefined;
let cachedIgdbEnv: IgdbEnv | undefined;
let cachedStorageEnv: StorageEnv | undefined;
let cachedSteamEnv: SteamEnv | undefined;
let cachedCronEnv: CronEnv | undefined;
let cachedWebPushEnv: WebPushEnv | undefined;
let cachedEpicEnv: EpicEnv | undefined;

export function getPublicEnv(): PublicEnv {
  cachedPublicEnv ??= parsePublicEnv({
    // Next solo reemplaza estas variables si se las nombra literalmente.
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
  return cachedPublicEnv;
}

export function getServerEnv(): ServerEnv {
  cachedServerEnv ??= parseServerEnv(process.env);
  return cachedServerEnv;
}

export function getIgdbEnv(): IgdbEnv {
  cachedIgdbEnv ??= parseIgdbEnv(process.env);
  return cachedIgdbEnv;
}

/** La secret key tiene acceso total: se lee solo acá y la usa únicamente el adapter de Storage. */
export function getStorageEnv(): StorageEnv {
  cachedStorageEnv ??= parseStorageEnv(process.env);
  return cachedStorageEnv;
}

/** La clave viaja en la query de cada pedido a Steam: solo la lee el adapter de Steam, que nunca registra URLs. */
export function getSteamEnv(): SteamEnv {
  cachedSteamEnv ??= parseSteamEnv(process.env);
  return cachedSteamEnv;
}

/** Como `getSteamEnv`, pero sin la clave devuelve `null`: que falte no es un error, la pantalla lo dice. */
export function findSteamEnv(): SteamEnv | null {
  if (cachedSteamEnv) {
    return cachedSteamEnv;
  }

  const parsed = steamEnvSchema.safeParse(process.env);

  if (parsed.success) {
    cachedSteamEnv = parsed.data;
  }

  return cachedSteamEnv ?? null;
}

/** Sin el secreto devuelve `null`: el cron lo registra y rechaza la llamada, sin tirar abajo la ruta. */
export function findCronEnv(): CronEnv | null {
  if (cachedCronEnv) {
    return cachedCronEnv;
  }

  const parsed = cronEnvSchema.safeParse(process.env);

  if (parsed.success) {
    cachedCronEnv = parsed.data;
  }

  return cachedCronEnv ?? null;
}

/**
 * Sin las claves VAPID devuelve `null`: no hay avisos, y Ajustes › Avisos lo dice (`09` design.md §10). La clave
 * privada firma cada envío: solo la usa el adapter de Web Push, que nunca la registra.
 */
export function findWebPushEnv(): WebPushEnv | null {
  if (cachedWebPushEnv) {
    return cachedWebPushEnv;
  }

  const parsed = webPushEnvSchema.safeParse(process.env);

  if (parsed.success) {
    cachedWebPushEnv = parsed.data;
    return cachedWebPushEnv;
  }

  logWebPushEnvProblem(parsed.error);
  return null;
}

const VAPID_ENV_KEYS = ["NEXT_PUBLIC_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "VAPID_SUBJECT"] as const;
let webPushEnvProblemLogged = false;

/**
 * Sin ninguna variable VAPID los avisos están apagados a propósito y no hay nada que decir. Con alguna cargada mal,
 * el log del servidor dice cuál y por qué, sin su valor, una sola vez por instancia.
 */
function logWebPushEnvProblem(error: z.ZodError): void {
  if (webPushEnvProblemLogged || !VAPID_ENV_KEYS.some((key) => process.env[key])) {
    return;
  }

  webPushEnvProblemLogged = true;
  logger.error("Las variables de Web Push no son válidas: los avisos quedan apagados", {
    problems: error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`),
  });
}

/** Sin la variable vale la dirección real: solo la cambian los e2e, que usan un servidor falso. */
export function getEpicEnv(): EpicEnv {
  cachedEpicEnv ??= parseEpicEnv(process.env);
  return cachedEpicEnv;
}
