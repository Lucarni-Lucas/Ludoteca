import { createSerwistRoute } from "@serwist/turbopack";

import { getPublicEnv } from "@/config/env";

import { OFFLINE_PATH } from "../../sw-routes";

// Cada build guarda de nuevo /offline: su HTML apunta a los scripts con hash de ese build.
const revision = crypto.randomUUID();

export const { dynamic, dynamicParams, revalidate, generateStaticParams, GET } = createSerwistRoute({
  swSrc: "src/app/sw.ts",
  additionalPrecacheEntries: [{ url: OFFLINE_PATH, revision }],
  // El nativo anda en Windows, Linux y Vercel; esbuild-wasm sería otra dependencia.
  useNativeEsbuild: true,
  esbuildOptions: {
    // esbuild no reemplaza las NEXT_PUBLIC_* como Next: el service worker necesita el origen del Storage.
    define: {
      "process.env.NEXT_PUBLIC_SUPABASE_URL": JSON.stringify(getPublicEnv().NEXT_PUBLIC_SUPABASE_URL),
    },
  },
});
