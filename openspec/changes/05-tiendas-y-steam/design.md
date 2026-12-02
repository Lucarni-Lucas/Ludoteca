# Design

## Context

La motivación está en `proposal.md` (Why) y los comportamientos en `specs/tiendas`, `specs/sincronizacion-steam` y `specs/familia-steam`. Lo que condiciona el cómo:

- **La cuenta de Steam ya se conecta en `04`.** `store_connection` guarda una cuenta por tienda y usuario (`account_id` = SteamID64) y tiene `last_synced_at` vacío, reservado para esta etapa. `import-service.ts` conecta la cuenta, trae la lista con `getOwnedGames` y la deja en la revisión como filas `import_item` de fuente `steam`.
- **Las copias ya se reconocen por tienda + ID en la tienda.** `copy` tiene `store_game_id`, `origin` (`manual` · `import` · `sync`, este último sin usar todavía) y la única `(user_id, store_id, store_game_id)`. Las copias Familia de Steam llegan a mano (sin `store_game_id`) o desde Playnite por «¿Es de tu familia?» (con el appid).
- **Lo confirmado en la importación queda como historia** (`04` design.md §10 y §18): cada `import_item` confirmado conserva `source`, `source_key` (el appid en Steam, `steam:<appid>` en Playnite), `excluded` y `confirmed_at`, aunque el juego ya no esté en la biblioteca. Es lo que hace que reimportar no traiga de vuelta lo que el usuario sacó o dejó afuera.
- **Steam Web API:** `IPlayerService/GetOwnedGames/v1` devuelve por juego `appid`, `name`, `playtime_forever` y, si se jugó en las últimas dos semanas, `playtime_2weeks`, los dos en minutos. No informa los juegos prestados por la familia. El adapter de `04` ya maneja la clave en la query, el timeout de 8 s y el perfil privado.
- **IGDB** ya cruza por appid de Steam (`findByExternalIds("steam", …)`) y por título (`searchMany` + `matchByTitle`), con la espera de 250 ms entre pedidos del adapter compartido.
- **Vercel Hobby:** crons una vez por día, con una precisión de ±59 min, solo en producción; Vercel manda `Authorization: Bearer <CRON_SECRET>` en cada llamada. El secreto ya está previsto en `docs/configuracion-externa.md` (etapa 05).
- **`/stores` ya existe** como «Próximamente» (`ComingSoon`) y está en la navegación de PC y celu.
- **Lucas ya importó su cuenta de Steam en producción**: hay una conexión con filas de Steam confirmadas y copias de Steam con `origin = import`.

## Goals / Non-Goals

**Goals:**

- Una sola regla de sincronización, pura en `model/store/`, que decide qué horas cambian, qué juegos se suman y qué copias desaparecieron, probada sin base ni red.
- Que la sincronización escriba todo o nada: si Steam o la base fallan a la mitad, la biblioteca queda igual.
- Que el cron diario y «Sincronizar ahora» corran exactamente el mismo código.
- La pantalla de Tiendas armada con lo que ya hay en la base, sin guardar conteos.

**Non-Goals:**

- Sincronizar solas Epic, GOG o Microsoft Store (`decisiones.md` §8).
- La sección «Avisos» que el diseño muestra al final de Tiendas (duplicados, gratis, bajadas de precio): llega con `06` y `09`.
- Avisos por notificación o por mail de lo que hizo la sincronización (`09`). Acá el aviso se ve en Tiendas.
- Detectar quién de la familia presta cada juego: Steam no lo informa.
- Sumar al juego base las horas de una demo o una beta que aparece en Steam (`04` §8 lo hace al importar): la sincronización las saltea.

## Decisions

### 1. Pantallas y diferencias con el diseño

| Pantalla | Referencia | Diferencias |
|---|---|---|
| Tiendas (PC y celu) | `design/Escritorio-Tiendas.dc.html`, `design/Movil-Tiendas.dc.html` | GOG y Microsoft Store no figuran en «Se sincronizan solas» (`decisiones.md` §5): si tienen juegos, van a «Importadas o a mano». «Sin conectar» lista todas las tiendas conocidas sin juegos, salvo Game Pass (§12), como una lista sin acción: en el diseño eran botones con «+» que no decían adónde llevaban, y agregar un juego ya está en el encabezado. Un grupo vacío no se muestra. La sección «Avisos» no se construye (Non-Goals). La tarjeta de Steam suma «Desconectar» y, debajo, los avisos de la sincronización (§11), que el diseño no muestra. El «cómo llega» de cada tienda es uno de tres textos (§12); el diseño tenía variantes sueltas como «Juegos físicos, a mano» o «Sin forma de importar». En el celu, la acción de la tarjeta dice «Importar» y «Agregar» como en el lienzo, y «Sincronizar ahora» es el botón con el ícono y el `aria-label` «Sincronizar Steam». El título del celu mide 32 px, como en las demás pantallas (`PageHeader`). |
| Familia de Steam | El panel de esas mismas pantallas | El texto del panel sin juegos («No tenés juegos de una familia de Steam») y el diálogo de confirmación no están en el diseño: el diálogo es el `ConfirmDialog` de `02`. Con más de tres juegos, el panel nombra tres y dice «y N más». |
| Importar, fuente Steam | `design/Escritorio-Importar.dc.html`, `design/Movil-Importar.dc.html` | La tarjeta de Steam conectada suma «Desconectar», junto a «Traer de nuevo». |

### 2. Rutas y acciones

| Ruta | Contenido |
|---|---|
| `/stores` | La pantalla de Tiendas. Declara `maxDuration = 20`, como las demás con base. |
| `GET /api/cron/steam-sync` | El cron diario. Solo responde con el `Authorization` correcto; devuelve cuántas cuentas sincronizó y cuántas fallaron, sin datos de nadie. `maxDuration = 60`. |

- **Server Actions** en `app/(app)/stores/actions.ts`: `syncSteamAction` («Sincronizar ahora»), `disconnectSteamAction`, `dismissSyncNoticeAction` («Entendido»), `leaveFamilyAction`, `undoLeaveFamilyAction` (recibe los ids de la salida) y `markMissingLostAction`, que llama a `markLost` del servicio de copias de `02`. Cada una valida con Zod, llama al servicio y devuelve la pantalla de Tiendas actualizada.
- **En Importar** se suma `disconnectSteamAction` a `app/(app)/import/actions.ts`, que llama al mismo método del servicio y devuelve la revisión. Son dos pantallas distintas, así que cada una tiene su acción.
- **El cron es un Route Handler y no una acción** porque lo llama Vercel por HTTP, sin sesión. Va en `vercel.json` (archivo nuevo) con `"schedule": "0 9 * * *"`: las 6 de Argentina, en UTC.
- «Importar de nuevo» lleva a `/import?source=playnite`, o a `/import?source=steam` si la tienda es Steam y la cuenta no está conectada (la ruta ya lo soporta desde `04` §2). «Agregar juego» lleva a `/add`.

### 3. Carpetas nuevas

Se proponen con este diseño y se crean al aprobarlo:

- `service/store/`: `store-service.ts` (la pantalla de Tiendas, desconectar y la familia), `steam-sync-service.ts` e `instance.ts`. El contexto `store` ya existe en `model/` y `persistence/`.
- `components/store/`: las tarjetas, los grupos, el panel de la familia y los avisos.
- `app/api/cron/steam-sync/`.
- `tests/service/store/`, `tests/components/store/`, `tests/app/api/cron/steam-sync/` y `tests/e2e/stores.spec.ts`.

Archivos nuevos en carpetas que ya existen: `model/store/steam-sync.ts`, `model/store/stores-overview.ts`, `model/store/relative-age.ts`, `model/copy/family.ts`, `persistence/mapper/store/steam-sync-mapper.ts`, `persistence/repository/store/steam-sync-writer.ts` y `hooks/use-stores.ts`. En `components/store/`: `StoreTile` (una tienda), `StoreGroups` (los tres grupos), `SteamTile` (la tarjeta de Steam con sus avisos), `FamilyPanel` y `store-text.ts`.

### 4. Modelo de datos

| Tabla | Cambio | Por qué |
|---|---|---|
| `store_connection` | Suma `initial_load_at`, `last_sync_failed_at`, `last_sync_failure` (enumerado `steam_sync_failure`: `unavailable` · `private`) y `notice_seen_at`, todas vacías por defecto | La carga inicial (§7), la falla (§9) y los avisos (§11) |
| `copy` | Suma `store_account_id` (texto) y `missing_since` (fecha), vacías | De qué cuenta vino la copia (§5) y desde cuándo no aparece (§8) |

- Las dos migraciones de columnas las genera drizzle-kit.
- **Hace falta una migración con SQL a mano**, para no pedirle a Lucas que vuelva a importar: completa `initial_load_at` (con su `updated_at`) en las conexiones de Steam cuyo usuario ya tiene alguna fila de Steam confirmada. Es una sola sentencia `update … where exists`, se avisa y se espera la aprobación antes de escribirla (`CLAUDE.md` §VI), como en `04`.
- No hay tabla nueva para la historia de la sincronización: se reutiliza `import_item` (§7).

### 5. Qué copias toca la sincronización

Una copia es **de la sincronización** si es de Steam, tiene `store_game_id`, no es Familia y no está marcada «Ya no lo tengo». Las copias Familia nunca se tocan (spec «Copias de la familia a mano»): ni horas ni avisos.

**`store_account_id` dice de qué cuenta vino la copia.** Lo completan la sincronización, en cada copia que ve en la cuenta, y la confirmación de la importación, en las copias de filas de la fuente Steam (en `confirmation-writer.ts`, con la cuenta conectada en ese momento). Hace falta para «Cambiar de cuenta»: sin él, al conectar otra cuenta la primera sincronización avisaría que desaparecieron todas las copias de la anterior.

- Una copia de la cuenta conectada, o sin cuenta (`store_account_id` vacío), que aparece en Steam: se le actualizan las horas y se le pone la cuenta.
- Una copia de otra cuenta no se toca: sus horas quedan como las dejó su cuenta.
- Solo una copia **de la cuenta conectada** puede quedar como «ya no aparece» (§8). Una sin cuenta que no aparece no avisa: nunca la vio esta cuenta.

Alternativa descartada: guardar en la conexión la lista de appids de la cuenta. Ocupa más, se desactualiza y no dice de qué cuenta es cada copia.

### 6. La sincronización, paso a paso

`syncUser(userId)` de `steam-sync-service.ts`, igual para el cron y para «Sincronizar ahora»:

1. Busca la conexión de Steam. Sin conexión, `SteamNotConnectedError`.
2. Pide la cuenta a Steam con `listOwnedGames` (§10). Si falla, guarda la falla (§9) y termina sin tocar nada más.
3. Lee del repositorio, en una consulta por cosa: las copias de Steam del usuario con su juego y su id de IGDB, los appids de la historia (§7) y los appids de la revisión abierta.
4. `planSteamSync` (`model/store/steam-sync.ts`, pura) decide las horas, las cuentas, las copias que dejan o vuelven a aparecer y qué appids son nuevos.
5. Para los nuevos, busca su juego en IGDB (§7) y `planNewSteamGames` decide si cada uno es un juego nuevo, una copia nueva en un juego que ya está o se saltea.
6. `applySteamSync` del repositorio (`steam-sync-writer.ts`) aplica todo en **una transacción**: horas, cuentas, `missing_since`, juegos y copias nuevas con `origin = sync`, las filas de historia, `last_synced_at = now()` y la falla borrada.
7. Devuelve el resultado: los juegos y las copias sumadas, para el aviso flotante.

La sincronización solo escribe `playtime_minutes`, `store_game_id` (al adoptar una copia, §7), `store_account_id` y `missing_since` en las copias que ya existen. **Nunca** el tipo, el estado, el puntaje ni «Oculto» (spec «No pisar lo que cambió el usuario»).

### 7. Juegos nuevos

**Qué appid es nuevo.** Uno que está en la cuenta y no tiene copia de Steam con ese `store_game_id`, no está en la historia y no está en la revisión abierta.

- **La historia** son los appids de las filas `import_item` de la fuente Steam (`source_key`) y de Playnite con `source_key` `steam:<appid>`, confirmadas o no. Ahí están los juegos que el usuario sacó de la biblioteca después de importarlos y los que dejó afuera con «No importar» (spec «Juego que el usuario sacó»).
- **La sincronización también escribe historia:** por cada appid que suma, adopta o saltea, inserta una fila `import_item` de Steam ya confirmada, con `title = ''` y sin datos de revisión, igual que lo que queda de una fila confirmada (`04` §18). Así, si después el usuario saca ese juego, no vuelve; y reimportar Steam desde Importar tampoco lo duplica.
- **Lo que está en la revisión abierta no se suma**: el usuario lo está revisando.

Alternativa descartada: una tabla propia de «appids ya vistos». Duplica lo que `import_item` ya guarda y obliga a cruzar las dos al reimportar.

**Solo después de la carga inicial.** La spec dice «una vez hecha la carga inicial»: la primera conexión entra por la revisión para no cargar cientos de juegos sin mirarlos (`decisiones.md` §1). Mientras `initial_load_at` está vacío, la sincronización actualiza horas y avisos pero no suma juegos. Lo completa `confirmation-writer.ts` cuando una confirmación incluye filas de Steam, en la misma transacción, junto con `last_synced_at` (una importación también cuenta como «última sincronización o importación»). Sin esto, «Empezar de nuevo» o el vencimiento de la revisión (que borran las filas de Steam sin confirmar) dejarían que la sincronización sume toda la cuenta de golpe. También queda hecha al conectar o traer de nuevo la cuenta si no queda ninguna fila de Steam sin confirmar (§19). La tarjeta de Steam dice «Confirmá la importación para que sumemos tus juegos nuevos», con un link a `/import?source=steam`, solo si falta la carga inicial y hay filas de Steam sin confirmar.

**Qué juego es.** Primero por appid con `findByExternalIds("steam", …)`; los que no aparecen, por título con `searchMany` y `matchByTitle` de `04`, y solo cruza un resultado `matched`. Lo que no cruza entra como juego cargado a mano con el nombre de Steam, que después se vincula con «Vincular con IGDB» de la ficha. No hay revisión: la spec pide que se sume solo.

**Qué se escribe** (`planNewSteamGames`):

| Caso | Resultado |
|---|---|
| El juego de IGDB no está en la biblioteca | Juego nuevo con copia «Steam · Comprado», `origin = sync`, las horas de Steam y la cuenta. Estado **Jugando** si `playtime_2weeks` > 0 y **Backlog** si no, por `system_key` (`PLAYING_KEY`, `BACKLOG_KEY`), con `status_since` = `clock.today()` y sin entrada del diario, como al importar |
| Ya está y tiene una copia de Steam sin `store_game_id` que no es Familia | Se adopta: la copia recibe el appid, las horas y la cuenta; su tipo queda como estaba |
| Ya está sin copia de Steam propia | Se le suma la copia «Steam · Comprado». Ni el estado ni el puntaje cambian |
| El título no es un juego (`detectNonGame` de `04`: demo, beta, soundtrack…) | Se saltea, con su fila de historia |

Si IGDB falla, las horas y los avisos se guardan igual y los appids nuevos quedan para la próxima sincronización, sin historia. La falla de IGDB no se muestra como falla de Steam.

### 8. Juegos que desaparecen de Steam

- Una copia de la sincronización y de la cuenta conectada que no aparece en la respuesta recibe `missing_since` = hoy, si no lo tenía. Si vuelve a aparecer, se vacía.
- La sincronización **nunca** la marca «Ya no lo tengo» sola (spec «Juegos que desaparecen de Steam»).
- La tarjeta de Steam lista las copias con `missing_since` y sin `lost_at`: «Elden Ring ya no aparece en tu cuenta de Steam», con «Marcar «Ya no lo tengo»», que abre el `LostCopyDialog` de `02` para elegir el motivo y la fecha. Al marcarla deja de aparecer en la lista.

### 9. Falla de Steam

- Cualquier error del adapter de Steam (`SteamUnavailableError`, `SteamTimeoutError`, `SteamGamesPrivateError`) corta la sincronización **antes de escribir nada** de la biblioteca: el pedido a Steam es el paso 2 y la transacción el 6.
- Se guardan `last_sync_failed_at = now()` y `last_sync_failure` (`private` para el perfil privado, `unavailable` para lo demás). La tarjeta muestra la falla si es más nueva que `last_synced_at`: «No se pudo sincronizar, probamos de nuevo mañana» (spec «Steam caído»), y con `private`, el mensaje de `04` sobre poner «Detalles del juego» como público.
- `syncUser` no lanza el error: devuelve `{ kind: "failed" }` para que «Sincronizar ahora» actualice la tarjeta y muestre el aviso flotante con el mismo texto. Un error de la base sí se propaga, como en todas las acciones.

### 10. Adapter de Steam

- Suma `listOwnedGames(steamId)`, que devuelve `SteamOwnedGame` de `model/store/steam-sync.ts`: `appId`, `title`, `playtimeMinutes` y `recentMinutes` (`playtime_2weeks`, 0 si no viene). El DTO suma `playtime_2weeks` opcional.
- `getOwnedGames` de `04` (filas de importación) pasa a usar el mismo pedido y su propio mapper. No cambia lo que devuelve.
- MSW suma respuestas con `playtime_2weeks`. La forma se confirma con una llamada real al implementar, como en `04` §6.

### 11. El aviso de lo que sumó la sincronización

- **No se guarda un aviso aparte:** los juegos sumados son las copias con `origin = sync` de Steam creadas después de `notice_seen_at` (o de la conexión, si está vacío). La tarjeta de Steam los muestra hasta que el usuario toca «Entendido», que guarda `notice_seen_at = now()`: «Sumamos 1 juego nuevo de Steam: Celeste», con plural ICU, tres nombres y «y N más».
- Las copias sumadas a juegos que ya estaban se nombran en una segunda línea: «Y sumamos la copia de Steam a 1 juego que ya tenías: Civilization VI».
- **Con «Sincronizar ahora»**, además, el aviso flotante dice lo mismo, o «Ya estaba al día» si no se sumó nada, o la falla (§9). Así lo eligió Lucas: el aviso del cron se ve en Tiendas, no en la biblioteca.
- Los avisos de «ya no aparece» (§8) no se descartan con «Entendido»: siguen mientras la copia falte y no esté marcada.

### 12. Tiendas: grupos y tarjetas

`buildStoresOverview` (`model/store/stores-overview.ts`, pura) recibe las tiendas disponibles, un resumen por tienda y la conexión de Steam, y arma los tres grupos:

- **«Se sincronizan solas»:** Steam, si la cuenta está conectada, tenga juegos o no.
- **«Importadas o a mano»:** las tiendas con al menos un juego visible (no oculto) con copia vigente, conocidas o propias del usuario. Steam sin conectar y con copias también va acá.
- **«Sin conectar»:** las tiendas conocidas sin juegos visibles, en el orden de `KNOWN_STORE_NAMES`. Las propias del usuario sin juegos visibles no aparecen (§19).
- **Game Pass no aparece en ningún grupo** (spec): es una suscripción. Se reconoce por un slug nuevo, `GAME_PASS_SLUG`, en `model/store/store.ts`.

**Cada tarjeta** (spec «Datos de cada tienda»):

| | Cómo llega | Cuándo | Acción |
|---|---|---|---|
| Steam conectada | «Con tu cuenta de Steam» | `last_synced_at` en tiempo relativo («hace un momento», «hace 2 h», «ayer», «el 12 nov»), o «Todavía no se sincronizó» | «Sincronizar ahora» y «Desconectar» |
| Con alguna copia importada | «Importación» | «importada el 12 nov»: la copia con `origin = import` más nueva | «Importar de nuevo» |
| Solo copias a mano | «A mano» | «cargado a mano» | «Agregar juego» |

- **La cantidad** es de juegos distintos con alguna copia vigente en esa tienda, sin contar los ocultos (`decisiones.md` §5: los ocultos no suman a los conteos). El repositorio devuelve cada copia con lo justo (`listStoreCopies` en `copy-repository.ts`: tienda, juego, oculto, vigente, importada y cuándo) y la cuenta `summarizeStores`, pura, en `model/store/stores-overview.ts`. Una consulta agrupada pedía `FILTER` en los agregados, que en Drizzle es SQL crudo; son unos miles de filas como mucho, y la biblioteca entera ya viaja al navegador.
- **El tiempo relativo** es puro (`model/store/relative-age.ts`): recibe el instante y el «ahora» y devuelve el tramo (`moment` hasta 5 min, `minutes`, `hours`, `yesterday` o `date`). El servicio lo calcula con `clock.now()` y la pantalla lo traduce con el catálogo, así el servidor y el navegador muestran lo mismo.
- **`clock.now()`:** `shared/clock.ts` suma un tipo `InstantClock` con `now(): Date`, aparte de `Clock`, y el `clock` de la app implementa los dos. Así los servicios que ya usan `Clock` y sus tests no cambian.

### 13. Familia de Steam

- **Las copias Familia de Steam** son las de tipo Familia, de la tienda Steam y vigentes. Se cargan a mano como desde `02`; la sincronización no las toca (§5).
- **El panel** (`model/copy/family.ts`, `familySummary`): cuántos juegos y cuáles. Con alguna, «Estás en una familia · 1 juego compartido que no es tuyo: Portal 2» y el botón «Salí de la familia». Sin ninguna, «No tenés juegos de una familia de Steam», sin botón.
- **«Salí de la familia»** pide confirmación con `ConfirmDialog`, que dice que Steam no deja unirse a otra familia durante un año. `planFamilyExit` marca todas las copias Familia de Steam vigentes con `lost_at = clock.today()` y `lost_reason = left_family`, y el repositorio lo aplica en una transacción. El juego conserva puntaje, horas y diario porque la marca es de la copia (`decisiones.md` §4, regla 3).
- **«Deshacer»:** la acción de salida devuelve los ids de las copias que marcó. El panel los guarda en su estado y muestra «Listo: Portal 2 pasó a «Ya no lo tengo». Tu puntaje y tus horas quedan guardados.» con «Deshacer», como el diseño. Deshacer manda esos ids, y el repositorio quita la marca solo de las copias del usuario que siguen siendo Familia y «Ya no lo tengo» con motivo `left_family`. Así vuelven exactamente las de esa salida y no otras que se habían perdido antes. Si se recarga la pantalla, «Deshacer» ya no aparece: cada copia se puede recuperar desde su ficha, como en `02`.

Alternativa descartada: guardar cada salida en una tabla para deshacerla en cualquier momento. La spec pide deshacer justo después, y la ficha ya permite recuperar una copia.

### 14. Desconectar

`disconnectSteam(userId)` de `store-service.ts` llama a `disconnect` de `steam-sync-writer.ts`, que hace todo en una transacción. Para no repetir el borrado de la revisión, `import-repository.ts` expone `discardOpenSourceIn(tx, …)`, que corre dentro de la transacción de quien llama (como `upsertIgdbCatalogs`):

1. Borra la fila de `store_connection` de Steam: se olvida la cuenta, y con ella `initial_load_at`, la falla y `notice_seen_at`. El cron deja de verla.
2. Borra las filas `import_item` de Steam sin confirmar y los `import_entry` sin confirmar que se quedan sin filas. Un juego a revisar que también tenía filas de IGN o Playnite queda con esas.
3. No toca las copias: siguen con sus horas y su `store_account_id`.

- Las dos pantallas piden confirmación con `ConfirmDialog` y después muestran «Desconectamos tu cuenta de Steam. Tus juegos quedan en la biblioteca.».
- **Cambiar de cuenta** es desconectar y conectar otra desde Importar, como en `04`: los juegos de la cuenta nueva entran a la revisión, y la nueva conexión arranca con `initial_load_at` vacío hasta confirmarla (§7). Las copias de la cuenta anterior quedan con su cuenta y no avisan que desaparecieron (§5).

### 15. El cron

- **El proxy de sesión lo deja pasar:** sin sesión, `resolveAccess` manda todo a `/login`, y Vercel no sigue redirecciones. `CRON_PATHS` en `security/resolve-access.ts` deja pasar solo la ruta exacta del cron; la ruta exige `CRON_SECRET`.
- **Autorización:** el Route Handler compara el `Authorization` con `Bearer ${CRON_SECRET}` usando `timingSafeEqual` de `node:crypto`. Sin el encabezado correcto, 401 sin cuerpo. Sin `CRON_SECRET` configurado, también 401, con un `logger.error`. `CRON_SECRET` se valida en `config/env.ts` con `findCronEnv()`, aparte de `getServerEnv()`, como Steam.
- **A quién sincroniza:** `listForSync()` de `store-connection-repository.ts` devuelve los pares `(userId, storeId, accountId)` de **todas** las conexiones de Steam. Es la única consulta que no filtra por el usuario de la sesión, porque el cron no tiene sesión; Lucas aprobó la excepción. Devuelve solo esos tres datos, solo la usa `syncAll` y cada sincronización corre después con los métodos de siempre, filtrados por ese usuario.
- **`syncAll`** sincroniza las cuentas de a una, en orden. La falla de una (Steam o la base) se registra con `logger.warn` y sigue con la siguiente.
- **Tiempo:** cada cuenta es un pedido a Steam y, con suerte, ninguno a IGDB. `maxDuration = 60` deja margen para unos pocos usuarios; Hobby permite hasta 300 s con Fluid compute (verificado en la documentación de Vercel).
- **Vercel no reintenta y puede llamar dos veces:** la sincronización compara contra la cuenta entera y sus escrituras no duplican (§6), así que repetirla no cambia nada.
- El cron también evita que Supabase pause el proyecto por inactividad (`decisiones.md` §2).

### 16. Validación y errores

- **Zod** en las acciones: ids uuid (los de «Deshacer», hasta `MAX_FAMILY_UNDO_IDS` = 500), y el motivo y la fecha de «Ya no lo tengo» con el esquema de `02`.
- **El servicio** verifica a través del repositorio que la conexión y las copias sean del usuario.
- Errores nuevos, con su código y su texto en `errors` de los dos catálogos: `SteamNotConnectedError` (sincronizar o desconectar sin cuenta) y `FamilyUndoNotFoundError` (ninguno de los ids sigue marcado por la salida).

### 17. Idiomas

Todo texto nuevo va en `stores` (pantalla) y `errors` de `es.json` y `en.json`, en la misma tarea que lo usa, con plurales ICU para las cantidades. Los textos de la spec se citan tal cual en español; en inglés se definen al implementar. Los nombres de juegos y de tiendas no se traducen.

### 18. Tests

- **Modelo:** `planSteamSync`, `planNewSteamGames`, `buildStoresOverview`, `relativeAge`, `familySummary` y `planFamilyExit`, con datos armados en el test. Acá viven la mayoría de los escenarios de las tres specs.
- **Adapter:** `listOwnedGames` con MSW: con y sin `playtime_2weeks`, perfil privado, 5xx y timeout.
- **Repositorios** contra PGlite con las migraciones: `applySteamSync` entero o nada, `listStoreCopies`, la salida y el deshacer de la familia, desconectar, y la migración que completa `initial_load_at`. Cada método nuevo con su test de «el usuario A no ve ni cambia nada del B»; `listForSync` con su propio test de que devuelve solo los tres datos.
- **Servicios** con repositorios y adapters falsos: `syncUser` (Steam caído no escribe nada, IGDB caído guarda las horas), `syncAll` (una cuenta que falla no frena a las demás), desconectar y la familia.
- **Route Handler del cron:** sin encabezado, con uno equivocado y con el correcto, con el servicio falso.
- **Componentes y hooks** con `renderWithIntl`: los tres grupos, cada tarjeta, el panel de la familia con «Deshacer», los avisos de Steam y «Desconectar» en Importar.
- **E2e** en `tests/e2e/stores.spec.ts`, a 390 y 1440 px y en inglés (`@i18n`): ver los grupos, «Sincronizar ahora» con un juego nuevo, desconectar, salir de la familia y deshacer. `tests/e2e/support/steam-server.mts` suma una forma de cambiar la cuenta falsa entre pasos (un juego nuevo, uno que desaparece, Steam caído). El cron no se prueba en e2e: corre solo en producción.

### 19. Ajustes después de probar en producción

Lucas probó la 05 en producción y encontró dos bugs y un issue abierto de Sonar.

**La carga inicial al reconectar.** Su conexión de Steam se borró con «Desconectar» y se volvió a crear con «Conectar»: la fila nueva arrancó con `initial_load_at` vacío. Sus 249 filas de Steam ya estaban confirmadas desde la 04, así que traer la cuenta no dejó nada para revisar ni confirmar, y la marca nunca se puso. El cartel quedó fijo y la sincronización no sumaba compras nuevas. La 0017 no tuvo nada que ver: había marcado la conexión anterior.

- `connect` de `import-service.ts` (lo usan «Conectar» y «Traer de nuevo»), después de guardar las filas y la cuenta, mira con `summarizeSources` si quedó alguna fila de Steam sin confirmar. Si no quedó ninguna, cada appid de la cuenta ya está en la historia y no hay nada que sumar sin revisar: llama a `markInitialLoad(userId, storeId)`, un método nuevo de `store-connection-repository.ts` que completa `initial_load_at` solo si está vacío.
- Con «Empezar de nuevo» o el vencimiento no se marca: ahí lo que faltaba revisar se descartó, y marcarlo sería sumar esos juegos sin mirarlos. La próxima vez que se traiga la cuenta, las filas vuelven a la revisión.
- **El cartel** pasa a depender de dos datos: `SteamCardView` cambia `initialLoadDone` por `pendingImport`, verdadero solo si falta la carga inicial y hay filas de Steam sin confirmar. Lo calcula una función pura, `needsImportConfirmation`, en `model/store/steam-sync.ts`; el servicio de Tiendas pide las filas abiertas con `summarizeSources` del repositorio de importación.
- No hace falta SQL a mano: después del deploy, Lucas toca «Traer de nuevo» una vez y su conexión queda marcada.
- El falso `createFakeConnections` de `tests/service/import/fakes.ts` (04) suma `markInitialLoad`, sin tocar aserciones, con el «sí» de Lucas. Los fixtures de la tarjeta en los tests de la 05 cambian por `pendingImport`.

**Tiendas y filtro con juegos ocultos.** Su única copia de Xbox es la de Microsoft Solitaire Collection, que está oculto. Tiendas mostraba «Xbox · Importación · 0 juegos», porque para entrar en un grupo alcanzaba con una copia vigente, y la biblioteca ofrecía Xbox con 0 juegos en el filtro, porque las opciones salían de todos los juegos y los conteos de los visibles.

- `buildStoresOverview` usa `visibleGames > 0` en lugar de `hasCurrentCopies` para «Importadas o a mano»; con eso una conocida con todo oculto cae en «Sin conectar» y una propia no aparece. `hasCurrentCopies` queda en `StoreSummary` pero ya no decide los grupos: sacarlo cambiaba tests de `summarizeStores` que no hacía falta tocar.
- La biblioteca le pasa a `listStoreOptions` los juegos que se ven con la opción elegida en «Ocultos» (`visibleGames(games, filters.hidden)`), sin cambiarle la firma: así ningún test de la 02 cambia. Si alguno cambiara, se frena y se pregunta.
- El test de la 05 «cuenta 0 juegos visibles en una tienda cuyos juegos están todos ocultos, sin sacarla del grupo» fija lo contrario y se modifica, con el «sí» de Lucas.

**El marcador de IGN** (`components/import/BookmarkletLink.tsx`, issue S6848 de la 04): el `<a>` se dibujaba sin `href` porque React 19 no acepta un `javascript:`, y Sonar lo leía como un elemento no interactivo con `onClick`. Se dibuja con `href="#"` y el efecto lo reemplaza por el marcador, como antes.

## Risks / Trade-offs

- **[El cron no corre o corre tarde]** (Vercel Hobby tiene ±59 min y no reintenta) → Si un día no corre, al siguiente se pone al día: la sincronización compara contra la cuenta entera, no contra cambios. «Sincronizar ahora» está siempre.
- **[Un juego nuevo cruza con la ficha equivocada]** → Por appid es exacto; por título solo cruza con nombre idéntico y un único resultado. Si pasa, se corrige con «Vincular con IGDB» de la ficha.
- **[Se suma un juego que el usuario no quiere]** (un free-to-play que abrió una vez) → Se saca de la biblioteca o se oculta como cualquier otro, y la historia evita que vuelva.
- **[El aviso del cron no se ve si el usuario no entra a Tiendas]** → El juego igual está en la biblioteca, en Backlog o Jugando. Los avisos por notificación llegan en `09`.
- **[Una copia Familia de Playnite con el appid de un juego que el usuario después compra]** → La única `(user_id, store_id, store_game_id)` no deja sumar otra copia de Steam con ese appid. La sincronización la saltea sin escribir historia y lo registra con `logger.warn`; el usuario cambia el tipo de la copia desde la ficha.
- **[Dos sincronizaciones a la vez]** (el cron y «Sincronizar ahora») → La única de `copy` y la de `import_item` frenan los duplicados; las inserciones usan `onConflictDoNothing` y la segunda termina igual.
- **[Las horas de Steam bajan]** (Steam a veces corrige horas) → Se toma lo que dice Steam: es «lo que dice la tienda» (`decisiones.md` §4).
- **[`listForSync` se usa fuera del cron]** → Su nombre y su comentario lo dicen, y su test fija que solo devuelve usuario, tienda y cuenta.
- **[Deshacer después de recargar]** → No se ofrece; cada copia se recupera desde su ficha.
- **[Sin carga inicial y sin cartel después de «Empezar de nuevo»]** → La sincronización actualiza horas pero no suma juegos, y la tarjeta no dice nada. Traer la cuenta de nuevo desde Importar devuelve las compras pendientes a la revisión (§19).

## Migration Plan

1. Migraciones generadas por drizzle-kit: las columnas nuevas de `store_connection` (con el enumerado `steam_sync_failure`) y de `copy`.
2. Migración con SQL a mano, **con la aprobación de Lucas antes de escribirla**: completa `initial_load_at` en las conexiones de Steam de los usuarios con filas de Steam confirmadas (§4).
3. Paso del usuario: `CRON_SECRET` en Vercel (Production), como dice `docs/configuracion-externa.md`, etapa 05. Sin él el cron responde 401 y «Sincronizar ahora» anda igual.
4. `vercel.json` con el cron entra en el mismo deploy.
5. Vuelta atrás: las columnas nuevas son opcionales, así que el deploy de `04` anda con la base migrada; solo deja de sincronizar. Se saca el cron de `vercel.json` y, si hiciera falta, una migración nueva borra las columnas.
