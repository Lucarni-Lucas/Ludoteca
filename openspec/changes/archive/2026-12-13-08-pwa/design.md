# Design

## Context

Ver `proposal.md` (Why) y `specs/pwa/spec.md`. Lo que hay hoy y condiciona el enfoque:

- **Todas las pantallas se pintan en el servidor en cada pedido.** Cada `page.tsx` de `(app)/` llama a `requireSessionUser()` y a los servicios, y pasa datos planos a una pantalla cliente (`LibraryScreen`, `CheckScreen`, `GameScreen`). Los filtros y «¿Lo tengo?» ya corren en el navegador con funciones de `model/` (`searchLibrary` busca también en `alternativeNames`), y escriben la búsqueda en la URL con `history.replaceState`.
- **No hay manifest, service worker ni íconos.** El `proxy` (`security/update-session.ts` + `resolve-access.ts`) manda a `/login` todo pedido sin sesión salvo `_next/static`, `_next/image` y archivos de imagen; el manifest se pide sin cookies, así que hoy terminaría en `/login`.
- **Next 16 compila con Turbopack** (`next build`), y `next.config.ts` ya envuelve la configuración con `createNextIntlPlugin`.
- **Portadas:** `GameCover` usa `<Image unoptimized>`, así que el navegador las pide directo a `images.igdb.com` (responde `Access-Control-Allow-Origin: *`, verificado), a Supabase Storage (también con CORS) o a cualquier URL https que cargó el usuario en un juego a mano.
- **La lista de la biblioteca ya trae la reseña** (`LibraryGame.review`, por el mapper compartido). El diario solo llega con la ficha (`getJournalService().listForGame`).
- **Cerrar sesión** es `signOutAction` en Ajustes › Cuenta, con `useSignOut` → `useRedirectingAction`. Todas las acciones que guardan pasan por `useServerAction` o `useRedirectingAction`.
- **Las búsquedas recientes de «¿Lo tengo?»** ya se guardan en el dispositivo (`localStorage`).
- **Los e2e** corren contra `next build && next start`, así que el service worker existirá en todos ellos.
- **`design/` no tiene** el aviso de sin conexión ni la sección «Instalar la app»: no hay pantalla de Ajustes diseñada.

## Goals / Non-Goals

**Goals:**
- Una sola fuente de datos sin conexión (la copia del dispositivo) con una sola fecha, la que dice el aviso.
- Reusar las pantallas cliente que ya existen para pintar sin conexión: nada de una segunda versión de la biblioteca, la ficha o «¿Lo tengo?».
- Que la app sin service worker (navegador viejo, e2e que lo bloquean) funcione igual que hoy.

**Non-Goals:**
- Guardar cambios sin conexión ni una cola para mandarlos después.
- Agregar juego, Importar, Tiendas, Ajustes y Suscripciones sin conexión: dicen que necesitan conexión.
- Guardar en caché el HTML de las pantallas: las páginas se piden siempre a la red.
- Web Push y la sincronización en segundo plano: `09-suscripciones-y-avisos`.
- Protección contra versiones mezcladas entre deploys (la «skew protection» de Vercel no está en el plan Hobby).

## Decisions

### 1. Serwist con su integración de Turbopack

Dependencias nuevas, todas en `devDependencies` como indica la guía de Serwist para Turbopack (https://serwist.pages.dev/docs/next/turbo), que es la que recomienda la guía de PWA de Next para el modo sin conexión:

- `@serwist/turbopack`: compila `src/app/sw.ts` y lo sirve desde una ruta (`src/app/serwist/[path]/route.ts` con `createSerwistRoute`), genera la lista de archivos de `/_next/static` para guardar al instalar (`self.__SW_MANIFEST`) y trae `SerwistProvider` para registrarlo.
- `serwist`: las estrategias (`NetworkFirst`, `CacheFirst`, `ExpirationPlugin`) y `skipWaiting`/`clientsClaim`.
- `esbuild`: lo usa `createSerwistRoute` para compilar el service worker (`useNativeEsbuild: true`).

Alternativas descartadas: un `public/sw.js` escrito a mano (no conoce los nombres con hash de los archivos de cada build, así que no puede guardar la página sin conexión con sus scripts, y queda fuera de TypeScript estricto), `@serwist/next` (solo webpack) y `next-pwa` (abandonado).

`next.config.ts` queda `withSerwist(withNextIntl(nextConfig))`. Antes de escribir, se revisa en la documentación de Serwist la firma exacta de `createSerwistRoute` y si agrega `Service-Worker-Allowed: /` (el script vive en `/serwist/sw.js` y necesita alcance `/`); si no lo agrega, se suma en `headers()` de `next.config.ts`.

### 2. Rutas públicas

`resolveAccess` deja pasar sin sesión, por ruta exacta como `CRON_PATHS`: `/serwist/sw.js`, `/manifest.webmanifest`, `/offline` y las rutas de los íconos generados. Sin esto el manifest (que el navegador pide sin cookies) y el service worker registrado desde `/login` terminarían en la pantalla de ingreso, y la página sin conexión guardada al instalar sería la de ingreso. Ninguna de esas rutas lee datos del usuario.

### 3. Manifest, íconos e iPhone

- `src/app/manifest.ts` (`MetadataRoute.Manifest`): `name` y `short_name` «Ludoteca», `start_url: "/library"`, `display: "standalone"`, `background_color` y `theme_color` con los valores de `--color-bg` de `tokens.css` (#0e1014). El manifest no puede leer variables de CSS, así que van como constantes con un comentario que dice de qué token salen.
- Íconos generados con `ImageResponse` de `next/og` (viene con Next, sin dependencia) a partir de `LogoIcon` sobre el fondo del tema: `src/app/icon.tsx` con `generateImageMetadata` para 192 y 512 px (uno «maskable», con margen) y `src/app/apple-icon.tsx` de 180 px para iPhone. `10-rediseno` cambia el ícono, así que no vale la pena dibujarlo aparte.
- En `layout.tsx`, `metadata.appleWebApp` (`capable`, `title`, `statusBarStyle`) y `viewport.themeColor`, para que Safari abra la app instalada sin la barra.

En la PC, Chrome y Edge abren una app `standalone` en su propia ventana con su ícono en la barra de tareas: no hace falta nada más (spec: «Instalar en la PC»).

### 4. Qué hace el service worker (`src/app/sw.ts`)

| Pedido | Estrategia | Por qué |
|---|---|---|
| `/_next/static/*` y `/offline` | Guardados al instalar (`precacheEntries` + `additionalPrecacheEntries` con la revisión del build) | La página sin conexión tiene que abrir sin red, con sus scripts y fuentes. |
| Navegación (`request.mode === "navigate"`) | `NetworkOnly` con `networkTimeoutSeconds` = `NAVIGATION_TIMEOUT_SECONDS` (6); si falla o vence, `/offline` | Con conexión siempre se pinta la página nueva. El tiempo máximo cubre la «mala señal»: el navegador sin conexión real falla enseguida, pero con señal mala puede quedarse esperando. No se guarda HTML porque tiene datos del usuario. Se descartó `NetworkFirst` sin guardar: al vencer el tiempo con la caché vacía, Serwist sigue esperando a la red en lugar de fallar, y nunca llegaría a `/offline`. |
| Portadas de `images.igdb.com` y del Storage de Supabase | `CacheFirst` en `covers`, pedidas en modo `cors`, con `ExpirationPlugin` (`maxEntries` = `MAX_CACHED_COVERS`, `purgeOnQuotaError`) | Los dos hosts responden con CORS, así que la respuesta se guarda con su tamaño real. |
| Portadas de otros hosts (URL cargada a mano) | `CacheFirst` en `covers-other`, sin CORS, con `maxEntries` chico y `CacheableResponsePlugin` para los estados 0 y 200 | Una respuesta opaca cuenta varios MB para la cuota del navegador: se guardan pocas. Sin el plugin, `CacheFirst` de Serwist solo guarda las de estado 200 y nunca guardaría una opaca (lo encontró el e2e). |
| Todo lo demás (`/api/*`, Server Actions, pedidos RSC) | No lo toca: va a la red | Ninguno sirve sin conexión y guardarlos mostraría datos viejos con conexión. |

`skipWaiting: true` y `clientsClaim: true` (§13). `navigationPreload: true`, como el ejemplo de Serwist: la navegación arranca en paralelo con el arranque del service worker.

`SerwistProvider` se monta con `cacheOnNavigation={false}` (por defecto le pide al service worker guardar cada URL a la que se navega, o sea HTML con datos del usuario) y `reloadOnOnline={false}` (por defecto recarga la página con el evento `online`, lo que borraría lo escrito en Agregar; la vuelta de la conexión la maneja §5). En `next dev` no se registra: la primera compilación de una página pasa los 6 s y no hay `/offline` guardado. La dirección del Storage de Supabase llega al service worker al compilarlo (`esbuildOptions.define`), porque esbuild no reemplaza las variables `NEXT_PUBLIC_*` como Next.

`/offline` se sirve **en la URL pedida**: Serwist responde a la navegación a `/games/123` con el HTML guardado de `/offline`, y Next toma `location.href` como URL inicial al hidratar (`create-initial-router-state.js`: «location.href is read as the initial value for canonicalUrl in the browser»), así que `usePathname()` y `useSearchParams()` devuelven `/games/123` y los filtros de la URL siguen andando.

### 5. La página sin conexión (`src/app/offline/`)

`page.tsx` es un server component sin datos del usuario que pinta `OfflineApp` (cliente). `OfflineApp`:

1. Lee la copia del dispositivo (§6). Si no hay (nunca se descargó, o se cerró sesión), pinta solo el aviso de arriba y «No hay datos de tu biblioteca en este dispositivo. Para usar Ludoteca sin conexión, abrila una vez con conexión.», sin la navegación.
2. Pone su propio `NextIntlClientProvider` con el idioma guardado en la copia y su catálogo (importa `MESSAGES`, unos 20 KB comprimidos por idioma): el HTML de `/offline` se guardó con el idioma que había al instalar el service worker, y el usuario pudo cambiarlo después.
3. Elige la pantalla con `offlineScreenOf(pathname)` (`model/device/`): `/library` → `LibraryScreen`, `/check` → `CheckScreen`, `/games/<uuid>` → `GameScreen`, otra ruta de la app → el panel «necesita conexión» (§9). Las pantallas reciben los mismos props que les pasa el servidor, sacados de la copia, dentro de `AppShell` y `StatusNamesProvider`.
4. **Navega sin ir al servidor:** escucha los clics en links internos en fase de captura y, en lugar de dejar que Next pida la ruta al servidor (que sin conexión espera hasta que el pedido falla y después recarga la página entera), hace `history.pushState`. Next intercepta `pushState` y actualiza su URL (`app-router.js`: «Patch pushState to ensure external changes to the history are reflected in the Next.js Router»), así que `usePathname` cambia y `OfflineApp` pinta la otra pantalla al instante. Atrás y adelante andan igual.
5. **Vuelta de la conexión:** con el evento `online`, al volver a la pestaña y cada cierto tiempo mientras está visible, pide `/manifest.webmanifest` con `cache: "no-store"` (no toca la base); si responde, `location.reload()` trae la página de verdad (spec: «Vuelve la señal» y «Página lenta»). Se prueba con un pedido y no solo con `navigator.onLine` porque con mala señal el navegador dice que está en línea. El intervalo depende de por qué apareció la página (§8): `OFFLINE_PROBE_INTERVAL_MS` (30 s) sin conexión y `SLOW_PROBE_INTERVAL_MS` (10 s) si la página fue lenta, porque ahí lo más probable es que el servidor responda enseguida (una función de Vercel o la base que estaban despertando). Si la prueba responde pero la página vuelve a vencer, se ve otra vez la página lenta y se sigue probando: no hay un límite de intentos, porque cada uno cuesta un pedido chico y la pantalla ya muestra datos.

### 6. La copia del dispositivo

- **Qué tiene** (`OfflineSnapshot` en `model/device/snapshot.ts`, datos planos): `version`, `userId`, `savedAt`, `locale`, `avatarInitial`, `showScoreLabel`, `statusGroups` y `games` (`LibraryGame[]`, con copias, etiquetas, precios vistos y nombres alternativos). Además, una entrada por ficha abierta: `{ gameId, journal, review, savedAt }`.
- **De dónde sale:** `GET /api/offline/snapshot` (`src/app/api/offline/snapshot/route.ts`), que llama a los mismos servicios que la biblioteca (`listLibrary`, `listGrouped`, `getPreferences`) para el usuario de la sesión, con `maxDuration` como las demás rutas que usan la base. Una sola descarga con una sola fecha: el «Datos de hace 2 h» es cierto para todo lo que se ve. Se descartó escribir la copia desde los props de cada pantalla: «¿Lo tengo?» no trae los estados ni las preferencias, y cada pantalla escribiría una parte con su propia fecha.
- **Cuándo se descarga** (`useOfflineSnapshot`, montado en `AppShell`), solo si un service worker controla la página (sin él no hay lectura sin conexión, y así los e2e que lo bloquean no suman consultas):
  - al abrir la app;
  - al volver la conexión;
  - unos segundos después de cada acción que guardó (`useServerAction` avisa al terminar bien; las de `useRedirectingAction` llevan a otra pantalla, y eso cuenta como navegación);
  - al navegar, si la última descarga tiene más de `SNAPSHOT_REFRESH_MIN_MS` (5 min).

  Varias causas juntas dan una sola descarga. Si falla, queda la copia anterior y no se avisa nada: con conexión, la pantalla ya muestra los datos del servidor.
- **Almacenamiento persistente:** con la app instalada (`display-mode: standalone`, o `navigator.standalone` en iPhone), después de guardar una copia y una sola vez por apertura, `requestPersistentStorage()` (`src/device/`) pide `navigator.storage.persist()` si `navigator.storage.persisted()` dice que todavía no lo es. Así el navegador no borra la copia cuando le falta espacio. En una pestaña común no se pide, porque Firefox muestra un permiso y la pantalla no tiene por qué preguntar nada. Si el navegador no tiene la API, dice que no o falla, la copia sigue andando igual y solo se anota en el logger: guardarla de forma persistente es una mejora, no una condición.
- **Dónde se guarda:** IndexedDB, en `src/device/offline-store.ts` (§14). `localStorage` no alcanza: es síncrono y tiene un límite de unos 5 MB, y la biblioteca con copias y los diarios guardados pueden pasarlo.
- **Otro usuario o versión vieja:** si la descarga trae otro `userId`, se borra todo antes de guardar. Si la `version` guardada no es `SNAPSHOT_VERSION` (cambió la forma en un deploy), la copia se ignora como si no existiera.

### 7. La ficha sin conexión

`GameScreen`, con conexión, guarda en el dispositivo el diario y la reseña de la ficha (`useRememberGameDetail`, cada vez que llegan del servidor, también después de guardar). Sin conexión:

- estado, puntaje, horas, copias, etiquetas y dónde comprarlo salen del juego en `games`;
- el diario y la reseña salen de la entrada de esa ficha; si no hay, en su lugar va «El diario y la reseña de este juego no están guardados en este dispositivo. Para verlos sin conexión, abrí la ficha una vez con conexión.» (spec: «Ficha nunca abierta»).

La reseña también viene en `games`, pero se muestra solo desde la ficha guardada, como pide la spec: así el diario y la reseña son siempre de la misma descarga.

### 8. Saber si hay conexión y el aviso de arriba

`ConnectivityProvider` (`hooks/use-connectivity.tsx`), montado en `AppShell`, da `{ mode, savedAt }`, con `mode` en `online`, `offline` o `slow`:

- en la página normal, `mode` es `online` u `offline` según `navigator.onLine` y los eventos `online`/`offline` (con `useSyncExternalStore`, sin errores de hidratación: en el servidor vale «en línea»);
- en `OfflineApp`, `mode` nunca es `online` hasta que la prueba del §5 recarga la página. Lo decide `shellMode(onLine)` en `model/device/offline-screen.ts`: si `navigator.onLine` es falso, `offline`; si es verdadero, la página apareció porque la navegación venció el tiempo máximo, así que es `slow`. Sigue a los eventos: un `offline` en medio pasa a `offline`, y un `online` prueba enseguida. En el mismo archivo, `reconnectProbeInterval(mode)` da el intervalo del §5 para cada caso.

`OfflineBanner` (`components/layout/`) va fijo arriba, encima de `TopNav` en la PC y arriba de todo en el celu, con `role="status"`. El aviso empuja el contenido hacia abajo en lugar de taparlo. La edad la calcula `dataAge(savedAt, now)` en `model/device/data-age.ts` (menos de 1 min, minutos, horas o días) y los textos salen de los catálogos con plural:

| `mode` | Con copia | Sin copia |
|---|---|---|
| `offline` | «Sin conexión · Datos de hace 2 h. Para guardar cambios necesitás conexión.» | «Sin conexión. Para guardar cambios necesitás conexión.» |
| `slow` | «No pudimos cargar los datos nuevos · Datos de hace 2 h. Volvemos a intentar en unos segundos.» | «No pudimos cargar los datos nuevos. Volvemos a intentar en unos segundos.» |

En `slow` las acciones que guardan siguen deshabilitadas, como en `offline`: la pantalla muestra la copia y no lo que hay en el servidor, así que guardar desde ahí podría pisar algo más nuevo. El aviso no lo explica porque dura segundos: la recarga trae la página de verdad.

### 9. Acciones deshabilitadas y pantallas que necesitan conexión

- **Biblioteca, ficha y «¿Lo tengo?»** se pueden usar sin conexión. Las secciones de `app/` que guardan leen `useConnectivity()` y pasan `disabled` a sus componentes, que no saben nada de la conexión: cambiar estado, «Editar», copias, diario, reseña, etiquetas, dónde comprarlo, «Avisar si está repetido», ocultar y mostrar en lote, «No avisar más». Buscar, filtrar, ordenar y navegar siguen andando.
- **Las demás pantallas de la app** (Agregar, Importar, Tiendas, Ajustes, Suscripciones) muestran `NeedsConnection` (`components/layout/`): «Esta pantalla necesita conexión. Cuando vuelva, se actualiza sola.». En `slow`, como sí hay conexión, dice «No pudimos cargar esta pantalla. Volvemos a intentar en unos segundos.». En la página normal, `AppShell` oculta el contenido con `hidden` en lugar de desmontarlo, así un corte breve no borra lo que se estaba escribiendo en Agregar. Qué pantallas funcionan sin conexión lo decide `offlineScreenOf` (§5), la misma función para los dos casos.

### 10. «¿Lo tengo?» sin conexión

`searchLibrary` ya busca en los nombres alternativos guardados, así que «GTA 5» encuentra Grand Theft Auto V sin cambios (spec: «Otro nombre sin señal»). Sin conexión, `CheckNoMatch` recibe `offline` y en lugar del veredicto «No lo tenés» y de los links a Agregar (que necesita conexión) muestra «No está en tu biblioteca. Sin conexión no pudimos buscarlo por otros nombres.».

### 11. Cerrar sesión borra la copia

`useSignOut`, antes de la acción:

- llama a `clearDeviceData()` (`src/device/`), que borra la base de IndexedDB y las cachés `covers` y `covers-other`;
- llama a `clearRecentSearches()`, que se suma a `hooks/use-recent-searches.ts` y borra `RECENT_SEARCHES_KEY` de `localStorage` (spec: «Búsquedas recientes al cerrar sesión»). Vive junto al hook que las escribe, así la clave no sale de ese archivo, y no en `src/device/`, que no depende de `hooks/`.

Si borrar falla, igual cierra sesión y lo anota en el logger: no se le impide salir a nadie. Lo que se guardó al instalar (`/_next/static` y `/offline`) no tiene datos del usuario y queda. Si la sesión se cerró por otro lado y entra otra cuenta, la regla del `userId` del §6 la borra en la primera descarga.

### 12. «Instalar la app» en Ajustes

Una sección nueva al final de Ajustes › Cuenta (`components/account/InstallSection.tsx`), alimentada por `useInstallApp` (`hooks/`):

- `InstallPromptProvider`, montado en el layout raíz, guarda el evento `beforeinstallprompt` apenas llega (Chrome lo manda al cargar la página, mucho antes de abrir Ajustes) y escucha `appinstalled`.
- `installOption({ standalone, ios, canPrompt })` en `model/device/install-option.ts` decide qué mostrar:
  - `installed` (abierta desde la app: `display-mode: standalone` o `navigator.standalone` en iPhone): no se muestra la sección (spec: «Ya instalada»);
  - `prompt` (hay evento guardado): el botón «Instalar la app», que llama a `prompt()` (spec: «Instalar desde Ajustes»);
  - `iosSteps` (iPhone o iPad con Safari): «En Safari, tocá Compartir y después «Agregar a inicio».», sin botón (spec: «Pasos en iPhone»);
  - `unsupported`: «Ludoteca se instala desde Chrome o Edge, en Android y en la PC, y desde Safari en iPhone. Si ya la instalaste, abrila desde su ícono.».
- La plataforma se detecta en el navegador, después de montar: en el servidor la sección no se pinta.

### 13. Versión nueva

Con `skipWaiting` y `clientsClaim`, el service worker nuevo se activa apenas se descarga y borra las cachés del build anterior, sin cartel. Las pantallas se piden siempre a la red (§4), así que la próxima vez que el usuario abre la app ya ve la versión nueva (spec: «Versión nueva»).

### 14. Carpetas nuevas (a confirmar antes de crearlas)

- **`src/model/device/`**, contexto nuevo `device`: lo que pasa en el dispositivo y no es de otro contexto. `snapshot.ts`, `data-age.ts`, `offline-screen.ts`, `install-option.ts`. Funciones puras, sin APIs del navegador.
- **`src/device/`**, transversal como `security/`: acceso a IndexedDB, Cache Storage y el almacenamiento persistente desde el navegador (`offline-store.ts`, `clear-device-data.ts`, `persistent-storage.ts`). No entra en `persistence/` porque esa capa es la base del servidor y la usa solo `service/`; tampoco en `adapter/`, que es para proveedores externos. Lo usan solo los hooks.

### 15. Pantallas de `design/`

No hay diseño para el aviso sin conexión, el panel «necesita conexión» ni «Instalar la app». Se arman con los tokens y los patrones que ya existen (el aviso con los colores de `Notice`, la sección de instalar como las demás de `AccountPanel`). Biblioteca, ficha y «¿Lo tengo?» sin conexión son las de `Escritorio-Juego`, `Movil-Juego`, `Movil-Biblioteca`, `Escritorio-LoTengo` y `Movil-LoTengo` con el aviso arriba y los botones deshabilitados: se comparan con esos `.dc.html` como cualquier pantalla tocada.

### 16. Cómo se prueba

- **Modelo:** `data-age`, `offline-screen` (con `shellMode` y `reconnectProbeInterval`), `install-option`, la versión y el dueño de la copia.
- **`src/device/`:** contra IndexedDB falsa con `fake-indexeddb` (dependencia de desarrollo nueva: jsdom no trae IndexedDB y la tienda tiene reglas propias, como borrar al cambiar de usuario o ignorar otra versión). Cache Storage se prueba en los e2e.
- **Hooks y componentes:** con una tienda falsa pasada por parámetro y `navigator.onLine` controlado; el evento `beforeinstallprompt` y `navigator.storage` se simulan.
- **Ruta de la copia:** con servicios falsos, que devuelve los datos del usuario de la sesión y nada de otro.
- **e2e:** `playwright.config.ts` bloquea el service worker en todos los proyectos (`serviceWorkers: "block"`), así los e2e de siempre no cambian de comportamiento; `tests/e2e/pwa.spec.ts` lo permite con `test.use`, espera a que controle la página y corta la red con `context.setOffline(true)`. Instalar no se puede automatizar: el e2e revisa el manifest y la sección de Ajustes (con el agente de usuario de un iPhone para los pasos).

## Risks / Trade-offs

- [`context.setOffline` de Playwright puede no cortar los pedidos que hace el service worker] → Verificado en `pwa.spec.ts`: sí los corta. En cambio, `context.route` no intercepta los pedidos del service worker, así que la página lenta se prueba trabando la base de los e2e y las portadas salen del servidor falso de IGDB.
- [Con conexión lenta pero real (base que tarda en despertar), la navegación vence a los 6 s y se ve la página con la copia] → El aviso dice «No pudimos cargar los datos nuevos…» y no «Sin conexión» (§8), y la prueba de cada 10 s la recarga sola (§5); el tiempo máximo es una constante con nombre para ajustarla después de usarla.
- [Con mala señal, `navigator.onLine` es verdadero aunque no llegue nada, así que se ve «No pudimos cargar los datos nuevos» en lugar de «Sin conexión», y se prueba cada 10 s] → Es lo que pasa de verdad: el navegador no tiene forma de distinguirlo. El aviso no miente (no se pudieron cargar) y la prueba es un pedido chico que no toca la base.
- [`navigator.storage.persist()` no garantiza nada: Chrome decide solo y Safari puede ignorarlo] → Es una mejora; si el navegador borra la copia, la próxima apertura con conexión la vuelve a bajar.
- [Chrome no manda `beforeinstallprompt` si la app ya está instalada y se abre en una pestaña, así que Ajustes cae en `unsupported`] → El texto de `unsupported` cubre ese caso («Si ya la instalaste, abrila desde su ícono.»).
- [Un deploy nuevo con `skipWaiting` borra los archivos viejos mientras una pestaña vieja sigue abierta] → Con conexión, esa pestaña los pide a la red como hoy; sin conexión, la próxima apertura usa los nuevos. Es el mismo riesgo de cualquier deploy en Vercel Hobby.
- [La copia puede ocupar varios MB en el celu] → Solo datos planos de la biblioteca y los diarios de las fichas abiertas; las portadas tienen tope de cantidad y se borran solas si falta espacio.
- [iPhone sin probar en un teléfono real (`docs/decisiones.md` §7)] → Los e2e cubren lo que se puede con WebKit y el agente de usuario de iPhone; lo demás queda como está anotado en las decisiones.
- [Si el service worker se rompe en producción, no se puede «desinstalar» con un rollback común] → Ver Migration Plan.

## Migration Plan

- Sin migraciones de base: la copia vive en el dispositivo y la ruta usa servicios existentes.
- Deploy normal en Vercel. El service worker se registra en la primera visita de cada dispositivo.
- **Rollback:** volver al deploy anterior no saca el service worker ya instalado. Si hiciera falta, se publica un `sw.ts` que en `activate` borra todas las cachés y llama a `self.registration.unregister()`; los dispositivos lo toman en la próxima visita con conexión.

## Open Questions

- El valor final de `NAVIGATION_TIMEOUT_SECONDS` (arranca en 6 s) y de `MAX_CACHED_COVERS`: se ajustan usando la app, sin cambiar el enfoque.
