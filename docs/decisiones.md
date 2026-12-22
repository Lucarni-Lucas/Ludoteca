# Ludoteca: decisiones

Lo que se decidió en la etapa técnica (5 y 6 de noviembre de 2026), sobre lo que plantea [`ludoteca-idea.md`](ludoteca-idea.md). El 11 de noviembre se sumaron los idiomas, el tipo de copia «Otro», el formulario de agregar con varias copias y puntaje, las notas del diario y las etiquetas del puntaje opcionales, a partir de la prueba de `02-nucleo-biblioteca`.

- Si algo de este documento contradice la idea, **manda este documento**.
- El comportamiento de la app está escrito como cambios de OpenSpec en [`openspec/changes/`](../openspec/changes/). Cuando un cambio se archiva, sus specs pasan a [`openspec/specs/`](../openspec/specs/) y desde ahí son la fuente de verdad.
- Las convenciones de código están en [`CLAUDE.md`](../CLAUDE.md).

---

## 1. Metodología

**OpenSpec** (spec-driven development) con Claude Code.

- Descartados: Spec Kit (genera demasiado markdown por cada función) y SpecDD (proyecto muy nuevo, con muy pocos ejemplos).
- Flujo por cambio: `/opsx:explore` (charlar decisiones) → `/opsx:propose` (propuesta, specs, diseño y tareas) → `/opsx:apply` (implementar) → `/opsx:archive` (pasar las specs a `openspec/specs/`).
- **Todo el producto ya está escrito como 9 cambios**, cada uno con su `proposal.md` y sus specs. Al arrancar una etapa se corre `/opsx:propose <nombre-del-cambio>`: detecta que el cambio existe y genera lo que falta (`design.md` y `tasks.md`) mirando el código que haya en ese momento.
- `openspec/specs/` arranca vacío: describe lo que la app ya hace, no lo que falta.
- Los artefactos van en español. Los títulos estructurales de OpenSpec y las palabras clave (SHALL, MUST, WHEN, THEN) quedan en inglés, porque el validador las necesita.
- Cada escenario de una spec tiene al menos un test.
- Antes de implementar un cambio, si hay algo para charlar, primero `/opsx:explore`.

### Etapas, en orden

| # | Cambio | Qué deja andando |
|---|---|---|
| 1 | `01-base` | Login, navegación de PC y celu, tokens de diseño, deploy. |
| 2 | `02-nucleo-biblioteca` | Juegos (de IGDB o a mano), copias, estados, biblioteca con filtros y orden, puntaje, horas jugadas a mano, juegos ocultos (antes «Sin interés»). |
| 3 | `03-idiomas` | Interfaz en español rioplatense y en inglés, con el idioma según el navegador o elegido en Ajustes. |
| 4 | `04-importacion` | Importar IGN, Playnite y la cuenta de Steam, con pantalla de revisión. |
| 5 | `05-tiendas-y-steam` | Pantalla de Tiendas, sincronización diaria con Steam y familia de Steam. |
| 6 | `06-lo-tengo` | «¿Lo tengo?», aviso de duplicados y «dónde comprarlo». |
| 7 | `07-diario-y-estados-propios` | Diario con sesiones y notas, horas jugadas, formulario al abandonar, estados y motivos editables, reseña, etiquetas y etiquetas del puntaje. |
| 8 | `08-pwa` | App instalable y lectura sin conexión. |
| 9 | `09-suscripciones-y-avisos` | Suscripciones, totales por moneda y avisos por notificación. Sin mails hasta tener dominio propio. |
| 10a | `10a-marco` | Primera parte del rediseño, a partir de `docs/ux-pendientes.md` y del diseño de `design/tukiteca/`. Nombre visible Tukiteca, ícono del cofre y dirección `tukiteca.vercel.app`; el proyecto y el repo siguen llamándose Ludoteca. Los colores, las tipografías y las reglas del diseño nuevo en toda la app, en el tema oscuro. Barras de arriba y de abajo con Mis juegos, ¿Lo tengo?, Importar y Suscripciones, y un engranaje para Ajustes; Tiendas pasa al menú de Ajustes hasta `10d`. Entrada, error y pantalla que no existe. |
| 10b1 | `10b1-mis-juegos` | Mis juegos: grilla y lista parejas, estados (también de varios grupos a la vez), filtros, orden, ocultos, repetidos, carga, vacío y sin resultados. |
| 10b2 | `10b2-seleccionar-varios` | Acciones sobre varios juegos: cambiar el estado, etiquetar, ocultar y quitar, con «Deshacer» en lo que se puede. Mantener apretado para seleccionar. La `10b` va en estas dos partes y no se divide más. |
| 10c | `10c-ficha-lo-tengo-y-agregar` | La ficha de un juego, «¿Lo tengo?», Agregar como ventana y las sugerencias del buscador de arriba. El cambio se escribe cuando esté su diseño. |
| 10d | `10d-importar-suscripciones-y-ajustes` | Importar, Suscripciones y Ajustes. Tiendas se reparte: la tarjeta de Steam a Importar y la familia a Ajustes › Cuenta. Se prende el tema claro (Selva de día) y se borran los colores viejos. El cambio se escribe cuando esté su diseño. |
| 11 | `11-mcp` | Un servidor MCP de Ludoteca para usarla desde cualquier IA que acepte MCP remoto (Claude, ChatGPT, Cursor y otras): consultar la biblioteca y hacer cambios hablando. Vive en la misma app de Vercel (`mcp-handler`) y llama a los mismos servicios que las pantallas. El usuario entra con su cuenta de Ludoteca a través del servidor OAuth 2.1 de Supabase, que en diciembre de 2026 está en beta y es gratis: confirmar que siga gratis antes de arrancar. Primero leer y agregar; las acciones que borran quedan afuera. El cambio se escribe después del rediseño. |
| 12 | `12-amigos` | Amigos: invitar con un link (quien entra por ese link queda como amigo), ver la Lilarka de un amigo y compararla con la tuya. Hace falta abrir el registro: publicar la app de Google, que hoy está en modo prueba, y pasar de la lista de mails permitidos a las invitaciones; y definir qué ve un amigo de tu colección. El cambio se escribe después de `11-mcp`. |
| 13 | `13-tuki` | Tuki, el tucán de la app, como asistente: primero simple y con reglas, sin IA (por ejemplo, «¿Cuánto tiempo tenés?» y te propone un juego de tu Lilarka que entre justo); más adelante, un asistente con un modelo entrenado. Su voz y sus momentos los define la guía de diseño, `design/tukiteca/guia.md`. El cambio se escribe después de `12-amigos`. |

Este orden cambia el de la charla en cuatro puntos:

- La importación va antes que «¿Lo tengo?», porque sin tus juegos cargados «¿Lo tengo?» no sirve.
- La primera conexión con Steam entra por la importación, con su revisión. Así no se cargan cientos de juegos sin revisar, y la revisión puede usar las horas de Steam para detectar los juegos que nunca abriste. La sincronización diaria viene después, en `05-tiendas-y-steam`.
- Las notificaciones necesitan la app instalable, así que la PWA va antes que los avisos.
- Los idiomas van apenas termina el núcleo: con dos etapas hechas, pasar los textos a catálogos es barato, y desde ahí cada pantalla nueva nace en los dos idiomas.

### Ramas, PR y CI (desde diciembre de 2026, antes de `09`)

Nada llega a `main` sin un PR: **rama → PR → CI en el PR → fusionar.**

1. **Rama:** cada etapa o tarea suelta se trabaja en su propia rama.
2. **PR a `main`:** al terminar, se abre un pull request.
3. **CI en el PR:** GitHub Actions corre lint, typecheck, Vitest y los e2e de los cuatro proyectos (`mobile-es`, `desktop-es`, `mobile-en`, `desktop-en`) con cada push a la rama del PR, y se puede correr a mano (`workflow_dispatch`). No corre en el push a `main`: lo que llega ahí ya pasó por el PR, y así no corre dos veces. Los e2e se reparten en 4 máquinas en paralelo (`--shard` de Playwright): cada una instala, compila y corre su parte. No hay un `next build` aparte: el de los e2e, con las variables de los servidores falsos, ya comprueba que la app compila. El job «CI completo» espera a lint, typecheck, Vitest y las 4 partes, y queda en verde solo si pasó todo: es el único check que exige la regla de `main`.
4. **Fusionar:** lo hace el usuario, con el CI en verde. Una etapa se archiva (`/opsx:archive`) dentro de su PR, y el PR se fusiona con el CI en verde después del archivo.

**Migraciones:** la vista previa de Vercel y producción usan la misma base de Supabase. Por eso, si un PR trae migraciones (`drizzle/`), el usuario las corre desde su PC con `npm run db:migrate` (usa `DATABASE_MIGRATION_URL`, que solo está en su `.env.local`) **antes de probar la vista previa del PR y antes de fusionarlo**. Mientras el PR está abierto, producción sigue con el código de `main` sobre la base ya migrada, así que una migración no puede romperlo: suma tablas o columnas, y lo que borra o renombra va en un PR posterior.

**Los e2e fuera del CI reusan su build:** si el código no cambió desde el último build de e2e, `npm run test:e2e` lo reusa (`tests/e2e/support/build-app.mts`). No reusa un build común, porque las variables públicas de los servidores falsos quedan fijas al compilar. En el CI se compila siempre.

### Claude Code en la nube

Además de la PC, se trabaja con Claude Code en la nube (claude.ai/code): cada sesión corre en un contenedor descartable con el repo recién clonado.

- **Entorno:** el script de configuración del entorno (en claude.ai/code, menú del entorno › Editar) pone Node 24 por defecto, corre `npm ci` y `npx playwright install --with-deps chromium`. Para eso el entorno permite `cdn.playwright.dev`, de donde Playwright baja el navegador.
- **Sin secretos:** la nube no tiene `.env.local` ni claves. Alcanza, porque los tests usan servidores falsos (Auth, IGDB, Steam) y PGlite. Por lo mismo, Claude no puede correr migraciones: las corre el usuario desde su PC.
- **Ramas:** Claude trabaja en una rama `claude/…`, la sube y abre el PR a `main`. Nunca fusiona ni sube nada directo a `main`.
- **Lo que se pierde:** el contenedor se borra al terminar la sesión; lo que no esté subido a la rama se pierde.

---

## 2. Stack e infraestructura

Todo con planes gratis.

| Pieza | Elección |
|---|---|
| App | Next.js (App Router) + TypeScript estricto, en Vercel (plan Hobby). |
| Base de datos | Postgres de Supabase (plan gratis). |
| Acceso a la base | Drizzle ORM: tablas con tipos y migraciones SQL generadas. |
| Login | Supabase Auth. |
| Archivos (portadas subidas) | Supabase Storage. |
| Conexión a la base | Transaction pooler de Supabase con `pg` (node-postgres) y `attachDatabasePool` de Vercel, que cierra las conexiones ociosas antes de que la función se suspenda. Pool chico y global, inactividad de 5 s y tiempos máximos de conexión y de consulta: ninguna consulta espera para siempre. |
| Validación en el borde | Zod. |
| Idiomas | next-intl, sin prefijo de idioma en las URL: el idioma sale de la cuenta o, si no hay, del navegador. Un catálogo de mensajes por idioma (español rioplatense e inglés). |
| Estilos | CSS Modules + `tokens.css`. Radix sin estilos para la ventana emergente, la barra del puntaje y los interruptores (solo aporta teclado y foco). Sin Tailwind ni librerías de componentes con diseño propio. |
| Tests | Vitest + React Testing Library + MSW. PGlite (Postgres en memoria, sin Docker) para los tests de repositorios. Playwright para los e2e, a 390 y 1440 px. |
| Calidad | ESLint estricto + `eslint-plugin-sonarjs`. SonarQube Cloud con el repo público: menos de 10 issues. |
| CI | GitHub Actions en cada PR a `main` (y a mano): lint, typecheck, Vitest y los e2e en 4 máquinas, cuyo build comprueba que la app compila (§1, «Ramas, PR y CI»). Deploys de preview en Vercel. |
| Tareas programadas | Tres crons de Vercel, cada uno una vez por día y en cualquier minuto de su hora (precisión de ±59 min): la sincronización de Steam a las 6 de Argentina (`05`), los avisos de cobros y vencimientos a las 10 y los gratis de Epic a las 14, apenas Epic los cambia (`09`). Van separados para que la falla de uno no corte a los otros. Como usan la base todos los días, también evitan que Supabase pause el proyecto por inactividad. |
| App instalable y sin conexión (desde `08`) | Manifest e íconos generados por Next. Service worker con Serwist en su integración de Turbopack (`@serwist/turbopack`): guarda al instalar los archivos de `/_next/static` y la página `/offline`, pide siempre las pantallas a la red con un tiempo máximo y guarda las portadas vistas. La copia de la biblioteca vive en IndexedDB y baja de `/api/offline/snapshot`. |
| Notificaciones | Web Push (VAPID). En iPhone solo funcionan con la app instalada. |
| Mails | Ninguno por ahora. Resend gratis sin dominio propio solo manda a la casilla de su propia cuenta, y un dominio cuesta plata. Los avisos por mail vuelven con Resend cuando haya dominio propio: `tukiteca.vercel.app` (`10a-marco`) no lo es. |
| Juegos gratis de Epic | El endpoint público y no oficial `freeGamesPromotions` de la tienda de Epic, sin clave. Cuenta todo lo que no es un complemento (en las ofertas de fiestas llegan como `OTHERS`, envueltos por Epic). Cruza con IGDB por ID (catálogo, ítems, oferta y el catálogo de las direcciones de sus imágenes) y, si no, por título sin la edición (`09` design.md §9). |
| Catálogo | IGDB, siempre desde el servidor: no acepta llamadas desde el navegador. Token de Twitch guardado y límite de 4 consultas por segundo. |
| Steam | Steam Web API oficial (`GetOwnedGames`: juegos y horas). |

```
PWA (celu / PC) ── tiene la biblioteca entera: filtros instantáneos, «¿Lo tengo?» sin conexión
   ├─ service worker (Serwist): /_next/static, /offline y portadas vistas
   └─ IndexedDB: la copia de la biblioteca y las fichas abiertas
   ▼
Vercel / Next.js
   ├─ páginas + Server Actions
   ├─ /api/offline/snapshot → la copia para leer sin conexión (08)
   ├─ /api/igdb    → IGDB
   ├─ /api/steam   → Steam Web API
   ├─ /api/import  → archivos de IGN y Playnite
   ├─ /api/cron/steam-sync → cron diario: sincroniza Steam (05)
   ├─ /api/cron/notices → cron diario a las 10 de Argentina: avisos de cobros y vencimientos (09)
   └─ /api/cron/epic-free → cron diario a las 14 de Argentina: gratis de Epic (09)
   ▼
Supabase: Postgres · Auth · Storage        Web Push · Epic (gratis de la semana)
```

**La biblioteca entera vive en el cliente.** Son cientos o pocos miles de juegos, así que filtros, orden y «¿Lo tengo?» se calculan en memoria, con las mismas funciones del modelo que usa el servidor.

---

## 3. Arquitectura

El detalle está en [`CLAUDE.md`](../CLAUDE.md). En resumen:

- **Capas estrictas, dependencias en un solo sentido:** `app/` (rutas y Server Actions) → `service/` → `persistence/repository/` → base de datos. A las APIs externas se llega solo por `adapter/<proveedor>/`.
- **Modelo rico, pero como funciones puras sobre datos.** No son clases porque las reglas tienen que correr en el servidor y también en el navegador sin conexión, y en Next las instancias de clase no pasan del servidor al navegador.
- **Cada validación en su nivel:** la forma del pedido con Zod en la Server Action, la existencia en el servicio y las invariantes en el modelo, con errores con nombre.
- **Aislamiento por usuario en cada repositorio.** Como Drizzle se conecta directo a la base, las reglas RLS de Supabase no protegen. Cada repositorio filtra por usuario y tiene su test de «el usuario A no ve nada del B».

---

## 4. Modelo de datos

**Pensado para varios usuarios desde el principio**, aunque por ahora el registro queda cerrado (ver §7). Todas las tablas con datos de un usuario llevan `user_id`; además, todas llevan `created_at` y `updated_at`, con ids uuid.

```
catalog_game        compartido: lo que viene de IGDB
  igdb_id (único), title, year, developer, cover_url, page_url,
  estimated_hours, endless (sugerido), parent_id (para ediciones),
  alternative_names (los otros nombres de IGDB, para «¿Lo tengo?»; vacío = todavía no se pidieron)
  los cargados a mano: source = manual + owner_id (solo los ve quien los creó)

library_game        de cada usuario
  user_id, catalog_game_id (único por usuario), status_id, status_since,
  score (0.0–10.0, opcional), review, not_interested, played_minutes_manual,
  correcciones propias: estimated_hours, endless, cover_url
  warn_duplicate: «Avisar si está repetido», prendido por defecto (`06`)
  hltb_hours: duración principal de HowLongToBeat que trajo IGN (no es una corrección)

copy                cómo lo tenés (de 0 a n por juego)
  library_game_id, store_id, kind: purchased | free | subscription | family | physical | other,
  kind_detail (texto corto, solo para other: ej. «Regalo»),
  store_game_id (ej. el appid de Steam), origin: sync | import | manual,
  única (user_id, store_id, store_game_id): las copias a mano, sin ID, no chocan,
  acquired_on, playtime_minutes (lo que dice la tienda), family_owner,
  subscription_id,
  lost_at, lost_reason: left_family | subscription_ended | left_catalog | sold | other,
  store_account_id (de qué cuenta de la tienda vino), missing_since (desde cuándo la sincronización no la ve)

store               las conocidas son de todos (user_id vacío); las «otra» son de cada usuario
  name, slug, sync: api | import | manual

status              estados de cada usuario
  group: in_progress | not_started | finished | dropped   ← fijo, vive en el código
  name, color (el de su grupo, no se cambia), position, system_key,
  active (desactivado: no se ofrece), removed_at (borrado: el diario lo sigue nombrando)

reason              motivos para dejar un juego: name, position, system_key (los de fábrica),
                    removed_at (quitado: no se ofrece y el diario lo sigue nombrando)

journal_entry       el diario
  library_game_id, kind: log | status_change, occurred_on, note,
  duration_minutes (lo anotado: con tiempo es una sesión y sin tiempo, una nota),
  from_status_id, to_status_id, played_minutes (cambio de estado; las horas al abandonar)
journal_entry_reason  los motivos de un abandono, muchos a muchos con reason

library_game        suma review (texto libre) y tags text[] (etiquetas libres; vacío es «sin etiquetas»)
price_seen          dónde comprarlo: library_game_id, store_id (lo único obligatorio), url, price con su currency, seen_on
subscription        name, description, price, currency, period_months, renews,
                    next_charge_on, billing_day (el día del mes en que cobra), expires_on, started_on, ended_on

user_settings       idioma, show_score_label (etiquetas del puntaje prendidas), charge_notice_days, expiry_notice_days,
                    warn_before_adding_owned y notify_epic_free (los interruptores)
push_subscription   una por dispositivo con notificaciones: endpoint, p256dh, auth; única (user_id, endpoint)
notification_log    avisos ya mandados: kind (charge | expiry | epic_free) y notice_key, únicos por usuario,
                    para que el cron no los repita
store_connection    una cuenta por tienda y usuario: store_id, account_id (SteamID64), last_synced_at,
                    initial_load_at (primera importación confirmada), last_sync_failed_at, last_sync_failure
                    (unavailable | private), notice_seen_at (el último «Entendido» de lo que sumó la sincronización)
import_item         una fila por cada fila de cada fuente: source (ign | playnite | steam), source_key,
                    lo leído (título, año, tienda, ID en la tienda, horas, estados y puntaje de IGN,
                    HowLongToBeat), el cruce (match_state, candidates) y la decisión sobre su copia
                    (copy_kind, excluded); única (user_id, source, source_key)
import_entry        un juego a revisar por cada juego de IGDB (o por fila que no cruzó): igdb_id,
                    catalog_game_id, multiplayer_only y las respuestas (status_key, endless_answer,
                    play_answer, excluded, manual_title); única (user_id, igdb_id)
```

**Reglas del modelo:**

1. **El catálogo es compartido y la biblioteca es de cada uno.**
   - Si corregís la duración, la portada o si el juego es sin fin, la corrección se guarda en tu `library_game`. Se muestra lo tuyo si existe y, si no, lo del catálogo.
   - Vincular un juego cargado a mano con IGDB es apuntar tu `library_game` a otra fila del catálogo. No se pierde ni el puntaje ni el diario.
2. **Un juego por usuario.** Si un juego llega por dos tiendas (ej. Civilization VI desde Epic y desde Steam), queda un juego con dos copias. Las ediciones («Platinum Edition», «GOTY») se guardan como el juego base que indica IGDB.
3. **«Ya no lo tengo» es una marca de la copia, no un tipo.** La copia conserva su tipo original y suma la fecha y el motivo.
   - El puntaje, el estado, las horas, el diario y la reseña son del juego: perder una copia no toca nada de eso.
   - Aunque se pierdan todas las copias, el juego queda en la biblioteca con todo.
4. **«Sin fin» es algo del juego**, no un estado. Un juego sin fin no tiene duración estimada, pero sí horas jugadas. Desde `04-importacion` no hay estado «Sin fin»: un juego sin fin que ya no jugás queda en «Jugado», con la marca.
5. **Horas jugadas:** si cargaste un total a mano, vale ese. Si no, se suma lo que dicen las tiendas, si alguna informa más de 0 h. Si no, se suman las sesiones del diario: una copia en 0 h (comprado en Steam y jugado en otro lado) no tapa las sesiones. Así no se cuentan dos veces.
6. **Estados con `system_key`:** aunque renombres un estado por defecto, la app sabe cuál es (ej. cuál es «Quiero jugarlo», aunque le cambies el nombre). La clave de «Quiero jugarlo» sigue siendo `wishlist`, aunque ya no sea la wishlist: es un nombre interno. Solo «Abandonado» pregunta por qué, y lo busca por su clave.
7. **La importación se guarda en tablas aparte** hasta que la confirmás, así la revisión se puede hacer en varias tandas. No hay `import_batch`: la revisión abierta son las filas sin `confirmed_at`, y las confirmadas quedan como historia para reconocerlas al reimportar (`04` design.md §4).

**No se guardan, se calculan:** el veredicto de «¿Lo tengo?», el aviso de duplicado, los totales por moneda y el «vence pronto» de cada suscripción.

---

## 5. Cambios respecto de la idea y del diseño

| Tema | Decisión |
|---|---|
| Estados por defecto (desde `04`) | En curso: Jugando, En pausa. Sin empezar: Quiero jugarlo (lo querés jugar pronto, lo tengas o no) y Backlog (antes «Pendiente»). Terminado: Completado y Jugado. Dejado: Abandonado (rojo) y Lo probé (lila: probar un juego y que no enganche no es negativo). Los nombres de los colores son los del sistema de diseño de `10a-marco`. Al elegir uno, cada estado de fábrica dice en una línea qué significa. |
| «Jugado» y la marca «Sin fin» | Al cambiar el estado y al agregar se ofrecen todos los estados. Elegir «Jugado» en un juego con final le pone la marca «Sin fin», y «Completado» en uno sin fin se la saca: las dos cosas se preguntan con un aviso al guardar, y «Aceptar» cambia el estado y la marca juntos. |
| Marca «100%» | Desde `04`, «100%» no es un estado: es una marca de «Completado», que se ve como «Completado · 100%». Se elige con la casilla «Lo completé al 100%» al pasar a Completado o desde «Editar», y se borra si el juego sale de Completado. Los juegos que estaban en el estado «100%» pasaron a «Completado · 100%», sin registro en el diario (`04` design.md §23). |
| Juegos sin fin que ya no jugás | Estado por defecto **«Jugado»**, en el grupo Terminado. Ya no hay estado «Sin fin»: los juegos que estaban ahí pasaron a «Jugado» con la marca, sin registro en el diario (`04` design.md §21). |
| Juegos que tenés pero nunca vas a jugar | **Ocultos** (antes «Sin interés»; no es un estado). No aparecen en la biblioteca, no suman a los conteos ni a estadísticas, siguen contando para «¿Lo tengo?» y se ven con el filtro «Ocultos», que tiene tres opciones: «No mostrar», «Mostrar ocultos» y «Solo ocultos». Las dos últimas cuentan como un filtro activo, y «Limpiar filtros» vuelve a «No mostrar» (desde `10b1`). Se ocultan y se vuelven a mostrar de a muchos juegos a la vez. |
| Filtro por marcas | «Sin fin» y «100%», con la cantidad de cada una, y se combina con los demás filtros. |
| «Ya no lo tengo» | Marca de la copia, con motivo (salí de la familia, terminó la suscripción, lo vendí u otro). En los filtros sigue apareciendo como «Ya no lo tengo». |
| Comprar algo de «Quiero jugarlo» | Desde `04`, agregar una copia no cambia el estado: «Quiero jugarlo» es una prioridad, no la wishlist. Un juego sin copias muestra «Sin copias», esté en el estado que esté. Un juego nuevo entra en Backlog, tenga copias o no. |
| Puntaje | Puede quedar vacío; vacío no es 0.0. Se muestra solo el número. Las etiquetas por rango (0.0–1.9 Horrible, 2.0–2.9 Muy malo, 3.0–3.9 Malo, 4.0–4.9 Flojo, 5.0–5.9 Regular, 6.0–6.9 Pasable, 7.0–7.9 Bueno, 8.0–8.9 Muy bueno, 9.0–9.9 Excelente, 10.0 Obra maestra) se prenden en Ajustes › Cuenta, apagadas por defecto, con rangos y nombres fijos (`07`). Renombrarlas quedó en `docs/ux-pendientes.md`. |
| Tipo de copia «Otro» | Para lo que no entra en los demás tipos, con un detalle opcional (ej. «Regalo»). Cuenta como propio, igual que Comprado, Gratis y Físico. |
| Formulario de agregar | Varias copias, una fila por copia con «Agregar otra copia»; puntaje y horas jugadas opcionales; «Año de lanzamiento» opcional, entre 1950 y el año que viene; los campos opcionales lo dicen. Nota opcional desde `07`. |
| Ayuda «?» | Junto a los términos propios: Oculto, Año de lanzamiento, Duración, Familia, Otro, A mano, Ya no lo tengo y Sin fin. |
| Diario (desde `07`) | «Anotar en el diario»: fecha (hoy por defecto), tiempo jugado opcional y texto opcional; con tiempo es una sesión y sin tiempo, una nota. Lo anotado se edita y se borra. Un cambio de estado no se edita, pero se borra con confirmación: se van con él sus motivos y su nota, y el juego sigue en su estado actual, desde la misma fecha (el estado y su «desde el…» son del juego, no del diario). Va de la entrada más nueva a la más vieja, y en el mismo día la última cargada arriba. |
| Estados y motivos (desde `07`) | Se renombran, se reordenan con «Subir» y «Bajar», se desactivan y se crean dentro de los grupos fijos; cada estado toma el color de su grupo y no se cambia. Un estado propio con juegos se borra preguntando a qué estado activo pasan, sin ninguno elegido: en una transacción, cada juego cambia de estado con su «Pasó a X» en el diario (al pasar a «Abandonado», con sus horas y sin formulario de motivos; a «Jugado» o «Completado», cambiando «Sin fin» como al aceptar el aviso) y recién ahí se borra. Un estado de fábrica renombrado ofrece «Restaurar nombre», que lo vuelve al de fábrica en el idioma elegido. Todo texto de la app que nombra un estado de fábrica dice su nombre actual. Un desactivado no se ofrece al cambiar de estado, al agregar ni en la importación, pero los destinos automáticos lo siguen usando: un juego nuevo sin estado elegido entra en Backlog y la sincronización de Steam suma en Jugando o Backlog aunque estén desactivados. |
| Formulario al abandonar (desde `07`) | Solo para «Abandonado», en dos pasos en la misma ventana: primero se guarda el estado y después «¿Por qué lo dejás?», con los motivos, la nota, «Saltear» y «Guardar». Las horas jugadas se guardan solas al cambiar de estado. En la biblioteca, un «i» solo si el abandono tiene algún motivo, con una ventanita pegada al ícono que muestra los motivos; la nota y las horas quedan en el diario. |
| Idiomas | Español rioplatense e inglés (`03`). Por defecto, español si el navegador está en español y si no inglés; se cambia en Ajustes. |
| Filtros en PC | Todos permiten elegir varias opciones, y se suma el rango de puntaje (como en el celu). Desde `10b1`, van en una barra arriba de la grilla, y se combinan estados de distintos grupos: los elegidos de los demás grupos quedan después de «También». Los estados ocupan siempre un solo renglón, que el grupo abierto y «También» se reparten por mitades; lo que un lado no usa lo aprovecha el otro, y lo que no entra va a «Más estados» y a «y N más». |
| Estadísticas | Oculta en el menú hasta que exista. |
| Celu | Se agrega un acceso a Ajustes. |
| Corte entre celu y PC (desde `10a`) | 1024 px en toda la app (antes 768): debajo, las barras del celu y el armado del celu, también en una tablet; desde ahí, la PC. Un solo corte, para que las barras y las pantallas cambien juntas y las zonas táctiles de 44 px valgan donde está la barra de abajo. La única excepción es Mis juegos (`10b1`): de 700 a 1023 px muestra las tarjetas en grilla, con las barras y las hojas del celu, porque una lista de un renglón por juego deja media tablet vacía. |
| Tamaño según la pantalla (desde `10b1`) | Hasta 1536 px de ancho, todo mide lo del diseño. Desde ahí crece junto, en proporción al ancho: 1,25 veces en 1920 px, con un tope por alto para los monitores ultraanchos. Por eso las medidas del CSS van en `rem` y `html` cambia cuánto vale; siguen en px los `@media` y las líneas de 1 a 3 px. En esos monitores, el zoom del navegador se nota menos: entre 100 % y 125 % no cambia nada en 1920 (`10b1` design.md §13). |
| Revisión de importación | Pantalla nueva, diseñada en `04-importacion`: `design/Escritorio-Importar.dc.html` y `design/Movil-Importar.dc.html`. Se llega desde la biblioteca vacía y, desde `10a-marco`, desde la sección Importar de la navegación (antes, desde Ajustes). |
| GOG y Microsoft Store | No se sincronizan solas en la v1 (el diseño las mostraba como sincronizadas). GOG entra por la importación de Playnite; Microsoft Store se carga a mano. |
| Tiendas (desde `05`) | Cuentan solo los juegos visibles: una tienda está en «Importadas o a mano» si tiene al menos un juego que no está oculto. «Sin conectar» son las tiendas conocidas sin juegos visibles, salvo Game Pass, que se maneja en Suscripciones; se muestran como lista, sin acción. Una tienda propia sin juegos visibles no aparece. La sección «Avisos» del diseño no va en Tiendas: los avisos se configuran en Ajustes › Avisos (`09`). |
| Filtro de tiendas de la biblioteca (desde `05`) | Ofrece las tiendas de los juegos que se ven según «Ocultos»: con «No mostrar», una tienda con todos sus juegos ocultos no aparece. |
| Sincronización con Steam (desde `05`) | Una vez por día (cron) y con «Sincronizar ahora». Actualiza las horas, avisa los juegos que ya no aparecen sin marcarlos y suma los nuevos en Jugando (si se jugaron en las últimas dos semanas) o Backlog, como «Steam · Comprado». Suma juegos recién con la carga inicial hecha: al confirmar la primera importación de Steam de esa cuenta, o al conectarla o traerla de nuevo sin que quede nada para revisar. El cartel «Confirmá la importación…» aparece solo si falta la carga y hay juegos de Steam esperando en Importar. Nunca cambia tipo, estado, puntaje ni «Oculto», ni toca las copias Familia. Una copia propia nueva vuelve a prender «Avisar si está repetido» en su juego (`06`). Lo que sumó se avisa en Tiendas hasta «Entendido» (`05` design.md). |
| Fecha en que conseguiste un juego | Opcional: ni Steam ni Playnite la informan. |
| Juegos repetidos (desde `06`) | Un juego está repetido si tiene dos o más copias propias vigentes y «Avisar si está repetido» prendido. La biblioteca los resume en un solo aviso, y su lista se abre aparte (ventana en la PC, hoja en el celu), con «No avisar más» por juego y «No avisar por ninguno»; la portada no lleva marca. «Avisar si está repetido» se prende y se apaga en la ficha, y vuelve a prenderse con cada copia propia nueva, venga de la ficha, de «Agregar juego», de la importación o de la sincronización de Steam. Reemplaza a la copia «Fue a propósito»: `copy.intentional_duplicate` no existe. |
| Monedas (desde `06`) | Se eligen de una lista con todas las monedas que conoce el navegador, cada una con su código y su nombre en el idioma de la interfaz («ARS · Peso argentino»), ARS y USD primero y un buscador. El servidor solo exige un código de tres letras. Los totales se agrupan por código. |
| Búsqueda de «Agregar juego» (desde `06`) | Desde 2 letras busca por el comienzo del nombre y por palabras, y pone primero lo que empieza igual: «hollow kni» encuentra Hollow Knight. |
| Sin conexión (desde `08`) | Solo lectura: biblioteca y «¿Lo tengo?» completos, con los nombres alternativos; de cada ficha, lo que está en la biblioteca (estado, puntaje, horas, copias, etiquetas), y el diario y la reseña solo de las fichas abiertas con conexión en ese dispositivo. Las portadas vistas se muestran; las demás, vacías. Un aviso fijo arriba dice desde cuándo son los datos, y las acciones que guardan se deshabilitan. Agregar, Importar, Tiendas, Ajustes y Suscripciones dicen que necesitan conexión. Si una página tarda más del tiempo máximo con señal, se ve la copia con «No pudimos cargar los datos nuevos…» y se recarga sola cuando responde. Cerrar sesión borra la copia, las fichas, las portadas y las búsquedas recientes de «¿Lo tengo?». Con la app instalada se pide almacenamiento persistente. Una versión nueva se usa sola al abrir la app, sin cartel. |

---

## 6. Carga inicial

| Fuente | Qué aporta | Cómo |
|---|---|---|
| **IGN** (303 juegos) | Estado y puntaje de lo que jugaste. | Ya exportado a JSON. Está en el proyecto Ludoteca de claude.ai (`datos/ign-export.json`), **no en el repo** porque el repo es público. Para volver a sacarlo, la guía «¿Cómo lo saco?» de `/import` ofrece un marcador del navegador (ver abajo). |
| **Steam** | Copias de Steam y horas jugadas. | API oficial, se sincroniza sola. |
| **Playnite** (211 juegos de Epic, y GOG si hay) | Copias de las demás tiendas. | Lo instalás en Windows, iniciás sesión en las tiendas, exportás a JSON y lo subís. Los pasos del exportador están en la guía «¿Cómo lo saco?» de `/import`. |
| **A mano** | Microsoft Store, itch.io, Switch, físicos. | Formulario de agregar. |

**Qué trae el export de IGN:** 303 juegos (162 Beat, 76 Backlog, 37 Quit, 18 Paused, 10 Playing), 220 con puntaje entero, 259 con ID de Steam y 274 con duraciones de HowLongToBeat. Ninguno trae plataforma ni reseña.

**Cómo pasan los estados de IGN:**

| IGN | Ludoteca |
|---|---|
| Playing | Jugando |
| Paused | En pausa |
| Beat | Completado (o «Jugado» si confirmás que es sin fin) |
| Quit | Abandonado |
| Backlog | Backlog, tenga copias o no |
| Wishlist | Quiero jugarlo |
| Beat y Quit a la vez (Overwatch) | Lo decidís en la revisión |

- Los estados se reconocen por su función (`system_key`), aunque el usuario los haya renombrado. Si un estado de fábrica está desactivado (`07`), la respuesta que lo usa no se ofrece y un juego que IGN trae en ese estado pregunta en «Elegí un estado». «Otro estado» ofrece todos los activos, también los creados por el usuario.
- Los puntajes enteros pasan tal cual: 8 queda como 8.0.
- **Cruce con IGDB:** primero por el ID de tienda: Steam y GOG. El ID de Epic que trae Playnite no es el que guarda IGDB, así que Epic cruza por título (verificado, `04` design.md §7). Por título, primero el nombre exacto de a 10 por pedido y después la búsqueda de a uno. Un solo resultado con el mismo nombre cruza aunque el año no coincida: el año de Epic suele ser el de la tienda (20XX llega con 2020 y en IGDB es de 2017). Varios con el mismo nombre, o uno solo con otro nombre, quedan para elegir.
- **Sin la edición:** si por título no aparece nada igual ni parecido y el título nombra una edición («Deluxe Edition», «Game of the Year Edition», «Complete»…), se busca de nuevo sin ella. Lo que aparezca así nunca cruza solo: «Styx: Shards of Darkness - Deluxe Edition» pregunta «¿Es este juego?» con «Styx: Shards of Darkness».
- **Mismo nombre desde varias fuentes:** lo que no cruzó solo y llega con el mismo nombre de IGN y de una tienda (Fortnite, Snakebird Complete) es una sola pregunta, que muestra cada origen, y una sola respuesta vale para todos. Si ese nombre ya tenía una respuesta cuando llega el otro archivo, el nuevo tiene su propia pregunta.
- **Lo que no es un juego** (demo, beta, Open Beta, Closed Beta, playtest, soundtrack, servidor…, por el final del título) se cuelga de su juego base si llega de la misma tienda o ya está en la biblioteca con esa tienda, y le suma sus horas. Si no, queda en «Listos para importar» como «No se importa · no es un juego», se puede traer con «Volver a revisar» y cuenta en el «sin importar» del resumen. Un título entre corchetes es un juego más: [REDACTED] es de 2024.
- **La importación es una revisión, no un volcado.** Cada juego está en un solo grupo, el primero que le toca. Cada grupo es una pregunta corta y **sus opciones son respuestas en palabras, sin ninguna marcada**: tocar una contesta solo esa pregunta, y el juego sigue al próximo grupo que le toque o, si no le queda ninguno, a «Listos para importar». No hay «Pasar a Listos». **Decir qué juego es** (elegir un candidato, «¿Es este juego?», buscarlo con otro nombre o cargarlo a mano) también es solo una respuesta: LOVE, con 0 h y sin puntaje, sigue a «¿Lo vas a jugar alguna vez?», y uno solo multijugador que llegó como terminado, a «¿Es sin fin?».
  - **Preguntas de a un juego** (1 a 3): la respuesta depende de cada juego, así que en lote solo vale «No importar». Cada juego dice cómo llegó («En Epic: Castlevania Anniversary Collection · 2019») y los candidatos se ven con portada, nombre completo y año.
  - **Grupos de lote** (4 a 7): se seleccionan varios y se toca la misma respuesta en la barra de selección.

  | # | Grupo | Le toca si… | Respuestas |
  |---|---|---|---|
  | 1 | ¿Cuál de estos es? | Varios candidatos de IGDB, o uno solo con otro nombre | Un candidato por tarjeta, «Ninguno, lo busco yo» y No importar. Con un solo candidato de otro nombre: «¿Es este juego?» con Sí · No, lo busco yo · No importar |
  | 2 | ¿Cómo lo dejaste? | Dos estados de IGN (Overwatch) | Un botón por estado en palabras («Lo terminaste», «Lo abandonaste») · Otro estado · No importar |
  | 3 | No lo encontré | Sin cruce con IGDB | Buscar con otro nombre · Cargar a mano · No importar; a lo que no parece un juego se le suma una línea que lo dice |
  | 4 | ¿Es de tu familia? | Steam de tu PC que tu cuenta no tiene | Sí, es de mi familia (Familia) · No, es mío (Comprado) · No importar |
  | 5 | ¿Es sin fin? | Completado y solo multijugador en IGDB | Sí, no se termina (Jugado · sin fin) · No, lo terminé (Completado) · No importar |
  | 6 | ¿Lo vas a jugar alguna vez? | En Backlog, sin puntaje, con alguna copia con horas conocidas y menos de 1 h en total | Sí, algún día (Backlog) · Ya lo jugué (pasa a 7) · No (oculto: no se ve en la biblioteca, pero cuenta para «¿Lo tengo?») · No importar |
  | 7 | Elegí un estado | 1 h o más sin un estado de IGN que sirva (no vino de IGN, o IGN lo tiene en Backlog), «Ya lo jugué», o un estado de IGN desactivado | Con final: Lo estoy jugando · Lo terminé · Lo abandoné · Lo probé. Sin fin: Lo sigo jugando · Ya no lo juego (Jugado) · Lo probé. En los dos: Otro estado (todos los estados; «Jugado» en un juego con final o «Completado» en uno solo multijugador piden el aviso de «Sin fin», y en lote un solo aviso con la cantidad) · Ocultar (Backlog, oculto) · No importar |
  | 8 | Listos para importar | Nada dudoso, o ya decidido | Cómo va a entrar («Entra como Backlog · Epic Games · Gratis», o «No se importa · no es un juego») y «Volver a revisar» |

- **«No importar» deja afuera el juego entero** en todos los grupos, también en «¿Es de tu familia?». El juego no desaparece: queda en «Listos para importar» como «No se importa», y «Volver a revisar» lo trae a su primera pregunta sin respuesta, por si se tocó sin querer. Al confirmar cuenta en «sin importar». El tipo de una copia se cambia, de a uno o en lote, con «¿Cómo lo conseguiste?». El aviso de cada respuesta dice cómo va a entrar («Beholder pasó a «Listos para importar», oculto.»). «Confirmar importación» suma todo lo que está en «Listos para importar» y lo demás sigue esperando.
- **El aviso dice adónde fue el juego:** «LOVE pasó a «¿Lo vas a jugar alguna vez?».», o cómo va a entrar si fue a «Listos para importar». En lote, si fueron a grupos distintos, cuántos fueron a cada uno.
- **«Volver a revisar»** aparece en cualquier grupo en un juego que tiene alguna respuesta (nunca en «¿Cuál de estos es?» ni en «No lo encontré») y lo devuelve a su primera pregunta sin ninguna, también un candidato elegido o un juego cargado a mano. El aviso dice adónde volvió. Los avisos de cada acción son flotantes, abajo de la pantalla.
- **«Empezar de nuevo»** borra, previa confirmación, los archivos subidos, lo traído de Steam y lo decidido sin confirmar. No toca la biblioteca, lo ya importado ni la cuenta de Steam conectada.
- **La revisión vence a los 7 días sin tocarla** (subir un archivo, traer de Steam, decidir, buscar con otro nombre o confirmar). Se chequea al abrir `/import`: si venció, se descarta como «Empezar de nuevo» y la pantalla lo avisa. No hay cron.
- **Al confirmar**, de cada juego confirmado queda solo lo que necesita reimportar sin duplicar: la fuente, su ID en la fuente y en qué quedó. El resto de lo que usó la revisión se borra.
- **Guías «¿Cómo lo saco?»:** cada fuente de archivo tiene la suya. La de Playnite explica el exportador (link a la página de su autor, Ludoteca no lo hospeda). La de IGN ofrece un **marcador del navegador** que, en www.ign.com con la sesión abierta, pide la biblioteca y los puntajes a la API de IGN (`mollusk.apis.ign.com/graphql`) y descarga `ign-export.json` con el mismo formato de siempre. Corre solo en el navegador y no manda nada a Ludoteca ni a terceros; la guía avisa que puede dejar de andar si IGN cambia su página.
- **Un juego que ya está en tu biblioteca** solo suma las copias que le falten: ni el estado ni el puntaje cambian.
- **Reimportar no duplica:** cada copia se reconoce por tienda + ID en la tienda, y un juego nunca recibe dos copias de la misma tienda desde la importación.
- **La sincronización usa la misma historia** (`05`): cada juego de Steam que suma, adopta o saltea deja su fila confirmada en `import_item`. Así un juego que el usuario sacó o dejó afuera con «No importar» no vuelve, y reimportar Steam no lo duplica.

---

## 7. Supuestos (revisables)

Decisiones chicas que tomé para poder escribir las specs. Si alguna no te cierra, se cambia en la spec antes de implementar esa etapa.

- **Login:** con Google mediante Supabase Auth. El registro queda cerrado a una lista de mails permitidos, porque el modelo es multiusuario pero varios usuarios sigue fuera de alcance.
- **Duración estimada:** se toma el tiempo «normal» de IGDB. Si IGDB no lo tiene, la duración principal de HowLongToBeat que vino de IGN.
- **Avisos por defecto:** 3 días antes de cada cobro, 7 días antes de cada vencimiento, por notificación (no hay mails). Se configuran en Ajustes › Avisos y las notificaciones se activan en cada dispositivo.
- **«Vence pronto»:** se marca cuando faltan tantos días como los del aviso de vencimiento o menos.
- **«Dónde comprarlo»:** el aviso de «puede haber cambiado» aparece cuando el precio tiene más de 30 días.
- **Aviso de bajadas de precio:** se muestra deshabilitado, como «Próximamente», porque el seguimiento automático de precios está fuera de alcance.
- **Búsquedas recientes de «¿Lo tengo?»:** se guardan en el dispositivo, no en la base, y se borran al cerrar sesión (`08`).
- **Aviso antes de agregar algo que ya tenés:** pasa a `09`, apagado por defecto. `06` solo avisa en la biblioteca los juegos que ya están repetidos.
- **Sin conexión:** se puede leer todo, pero las acciones que guardan cambios quedan deshabilitadas, con un aviso. Una pantalla que no responde en 6 s muestra la copia del dispositivo con el aviso «No pudimos cargar los datos nuevos…», sin decir «Sin conexión», y se recarga sola cuando el servidor responde; el tiempo se ajusta usando la app (`08` design.md §4).
- **Detalle de una copia «Otro»:** hasta 40 caracteres.
- **iPhone sin probar:** la app se puede instalar en iPhone y Ajustes muestra los pasos, pero entrar con Google desde la app instalada en iPhone no se probó en un teléfono real (no hay uno a mano). Se prueba cuando alguien con iPhone use la app; BrowserStack tiene iPhones reales en la nube, con un plan gratis para proyectos open source que hay que pedir.
- **Base que no responde:** la pantalla avisa y ofrece «Reintentar» en menos de 15 segundos.

---

## 8. Fuera de alcance

Igual que en la idea: extensión de navegador, estadísticas y resumen del año, seguimiento automático de precios y perfil público. Las funciones para varios usuarios (amigos, invitaciones, comparar colecciones) quedan para `12-amigos`, y «¿Qué juego juego?», para Tuki en `13-tuki`: hasta entonces, el registro sigue cerrado y no hay nada para compartir.

También queda para después sincronizar solas Epic, GOG o Xbox. Cada una sería su propio cambio.

---

## 9. Se resuelve dentro de cada cambio, con `/opsx:explore`

- ~~El endpoint de los gratis de Epic y cada cuánto consultarlo (etapa 9).~~ Resuelto en `09-suscripciones-y-avisos` (design.md §9 y §11): `freeGamesPromotions`, una vez por día con su propio cron a las 14 de Argentina (los gratis cambian a las 12); un juego es gratis si tiene una promoción vigente con `discountPercentage` 0, y su `endDate` dice hasta cuándo.
- ~~El formato exacto del export de Playnite (etapa 4).~~ Resuelto en `04-importacion` (design.md §5): PlayniteLibraryExporter con `schemaVersion = 1`; cada juego trae `sourceName`, `providerGameId`, `playtimeSeconds` y `releaseDate`, y los de Steam son solo los instalados, con 0 h.
- ~~El diseño visual de la pantalla de revisión de importación (etapa 4).~~ Resuelto en `04-importacion` (design.md §15): `design/Escritorio-Importar.dc.html` y `design/Movil-Importar.dc.html`.
- ~~Cómo detectar «solo multijugador» en IGDB (etapa 4).~~ Resuelto en `04-importacion` (design.md §7): IGDB lista modos de juego y ninguno es `single-player`; un juego sin modos cargados no cuenta.
- ~~Cómo mostrar en el idioma elegido los nombres por defecto que hoy se guardan en la base, sin pisar los que renombre el usuario (etapa 3).~~ Resuelto en `03-idiomas` (design.md §8): un estado con `system_key` que conserva su nombre de fábrica se muestra con el nombre por defecto del idioma elegido; cualquier otro nombre, tal cual. Sin migración.
