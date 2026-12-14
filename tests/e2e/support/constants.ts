export const APP_PORT = 3100;
export const AUTH_PORT = 54399;
export const DB_PORT = 54398;
export const IGDB_PORT = 54397;
export const DB_CONTROL_PORT = 54396;
// pglite-socket, detrás del pooler que escucha en DB_PORT.
export const DB_INTERNAL_PORT = 54395;

export const APP_URL = `http://localhost:${APP_PORT}`;
export const AUTH_URL = `http://127.0.0.1:${AUTH_PORT}`;
export const DB_URL = `postgresql://postgres:postgres@127.0.0.1:${DB_PORT}/postgres`;
export const IGDB_URL = `http://127.0.0.1:${IGDB_PORT}`;
export const DB_CONTROL_URL = `http://127.0.0.1:${DB_CONTROL_PORT}`;

export const SIGN_IN_AS_PATH = "/__test/sign-in-as";
export const ALLOW_ACCOUNT_PATH = "/__test/allow-account";
export const STALL_DATABASE_PATH = "/__test/stall-database";
export const RESUME_DATABASE_PATH = "/__test/resume-database";
export const DATABASE_STATUS_PATH = "/__test/database-status";

export const ALLOWED_ACCOUNT = { email: "permitido@ludoteca.test", name: "Lucía Prueba" };
export const OTHER_ACCOUNT = { email: "ajeno@ludoteca.test", name: "Alguien Ajeno" };

export const STEAM_PORT = 54394;
export const STEAM_URL = `http://127.0.0.1:${STEAM_PORT}`;
export const STEAM_API_KEY = "clave-steam-e2e";
/** La cuenta pública del servidor falso de Steam, y una con los juegos privados. */
export const STEAM_PUBLIC_ID = "76561190000000001";
export const STEAM_PRIVATE_ID = "76561190000000002";
export const STEAM_PUBLIC_VANITY = "lucia-prueba";
/** Cambia lo que el servidor falso de Steam responde para una cuenta: sus juegos, o que Steam no responde. */
export const STEAM_ACCOUNT_PATH = "/__test/account";

/** Una portada que sirve el servidor falso de IGDB, para los e2e de sin conexión (`08`); otra imagen de /covers/ no existe. */
export const FAKE_COVER_PATH = "/covers/vista.png";

/** Las variables de la app de los e2e: apuntan a los servidores falsos. Las públicas quedan fijas al compilar. */
export const APP_ENV = {
  NEXT_PUBLIC_SUPABASE_URL: AUTH_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_e2e",
  DATABASE_URL: DB_URL,
  // Como en producción: el pooler de db-server.mts reparte la única conexión de PGlite.
  DATABASE_POOL_MAX: "10",
  TWITCH_CLIENT_ID: "cliente-e2e",
  TWITCH_CLIENT_SECRET: "secreto-e2e",
  IGDB_API_URL: `${IGDB_URL}/v4`,
  TWITCH_TOKEN_URL: `${IGDB_URL}/token`,
  STEAM_API_KEY,
  STEAM_API_URL: STEAM_URL,
};
