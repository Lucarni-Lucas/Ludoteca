# Design

## Context

La motivación está en `proposal.md` (Why) y los comportamientos en `specs/suscripciones`, `specs/avisos` y `specs/copias`. Lo que condiciona el cómo:

- **Sin mails** (`proposal.md`, Impact): los avisos llegan solo por notificación (Web Push) y se configuran en **Ajustes › Avisos**, no en Tiendas ni en Suscripciones.
- **Copias.** `copy.kind` ya tiene `subscription` y `copy.lost_reason` ya tiene `subscription_ended` (`02`). `markLost` y `recover` existen en el servicio de copias, y el `LostCopyDialog` lista los motivos de `LOST_REASONS`. Una copia Suscripción hoy no sabe de qué suscripción es.
- **«¿Lo tengo?» y la propiedad** (`06`): `isOwnCopyKind`, `isOwned` y `ownershipVerdict` de `model/copy/` ya dicen qué es una copia propia vigente. Los avisos de Epic y de «antes de agregar» usan esas funciones.
- **«Avisar si está repetido»** (`06`): `library_game.warn_duplicate`, prendido por defecto, se apaga desde la ficha o el aviso de duplicados y **vuelve a prenderse con cada copia propia nueva**, también desde `addCopy`.
- **Los estados** se buscan por `system_key` (`WISHLIST_KEY`, `BACKLOG_KEY`), nunca por nombre (`07` design.md, «Función conservada»).
- **El cron de Steam** (`05`): `GET /api/cron/steam-sync` a las 9 UTC (`vercel.json`), con `CRON_SECRET` comparado en tiempo constante y la ruta exceptuada de la sesión en `security/resolve-access.ts` (`CRON_PATHS`).
- **La app instalable** (`08`): service worker de Serwist en `src/app/sw.ts`, compilado con esbuild; la detección de iPhone (`isAppleMobile`) y de app instalada ya existen en `model/device/install-option.ts` y `hooks/use-install-app.tsx`; la sección «Instalar la app» vive en Ajustes › Cuenta (`InstallSection`).
- **Ajustes** tiene `/settings/statuses` y `/settings/account`, con `SettingsNav` y `useSettingsPage` (que hoy distingue solo esas dos). El diseño de Ajustes (`design/Escritorio-Estados.dc.html`) ya tenía una entrada «Tiendas y avisos».
- **«Dónde comprarlo»** (`06`) elige la moneda con `CurrencyPicker` (`components/ui/`) y `use-currencies.ts`; el servidor solo exige el código ISO con `assertCurrencyCode`.
- **`clock`** da el día en la zona de Buenos Aires (`APP_TIME_ZONE`), aunque Vercel corra en UTC.
- **`user_settings`** tiene una fila por usuario, que no existe hasta que cambia algo: sin fila, todo vale por defecto.
- **Los e2e** arrancan la app con `next start` y las variables de `APP_ENV` (`tests/e2e/support/constants.ts`), que apuntan a servidores falsos. En la PC de Lucas, Next además lee su `.env.local`: una variable que `APP_ENV` no define sale de ahí.
- **Pantallas actuales:** `/subscriptions` es un `ComingSoon`.

### Lo confirmado del endpoint de Epic

`GET https://store-site-backend-static-ipv4.ak.epicgames.com/freeGamesPromotions?locale=en-US&country=AR&allowCountries=AR`. Público, sin clave y no documentado por Epic. Desde la nube de Claude Code el host está bloqueado, así que la forma se confirmó con una respuesta real publicada en el README de `andrevarandas/epic-free-games` y con los tipos de la librería `epic-free-games` 4.1.4 de npm, que lee esa misma dirección:

- La lista está en `data.Catalog.searchStore.elements`. Cada elemento es una oferta: `title`, `id` (la oferta, 32 hexadecimales), `namespace` (el catálogo del producto, 32 hexadecimales), `items[]` (`id` y `namespace` del ítem de catálogo), `offerType` (`BASE_GAME`, `ADD_ON`, `BUNDLE`, `OTHERS`…), `productSlug`, `urlSlug`, `catalogNs.mappings[]` y `offerMappings[]` (`pageSlug` y `pageType`), `keyImages`, `price.totalPrice` y `promotions`.
- **Hasta cuándo es gratis:** `promotions.promotionalOffers[].promotionalOffers[]` trae las promociones vigentes y `upcomingPromotionalOffers` las próximas, cada una con `startDate`, `endDate` (ISO en UTC, por ejemplo `2023-11-02T15:00:00.000Z`) y `discountSetting.discountPercentage`, que es **el porcentaje que se paga**: `0` es gratis. Un mismo elemento puede tener a la vez una promoción del 50 % y otra del 0 %, así que no alcanza con mirar la primera. `promotions` puede venir `null`, y `price.totalPrice` puede venir vacío, así que el precio no sirve para decidir.
- **La página del juego:** el `pageSlug` de `offerMappings` (o de `catalogNs.mappings`) con `pageType` `productHome` arma `https://store.epicgames.com/p/<pageSlug>`; si los dos vienen vacíos, el `productSlug`, que puede venir `null` o con el texto `"[]"` (el «Mystery Game» sin revelar). `urlSlug` no sirve: es un hexadecimal o un nombre interno («holidaysale-mysterygame1-2026»).
- Los gratis semanales cambian los jueves a las 15 UTC (las 12 de Argentina). En diciembre Epic suele regalar uno por día, de 16 UTC a 16 UTC; antes de revelarse, esos aparecen como «Mystery Game» solo en `upcomingPromotionalOffers`.
- **Cómo se cruza con IGDB:** el endpoint no trae ningún ID de Steam ni de IGDB, y `04` §7 vio que no se sabe qué ID de Epic guarda IGDB. Se prueba primero por ID (el catálogo, los ítems, la oferta y el catálogo de las direcciones de las imágenes) y después por título sin la edición (§9).

**Verificado con la respuesta real** (tarea 5.1, 15 dic 2026, que Lucas corrió en su PC; es la muestra `epic-holiday-sale-sample.json` de los tests): en la oferta de fiestas los gratis vienen envueltos por Epic. Los dos elementos (el gratis, «Skull and Bones Deluxe Edition», y el próximo, «Mystery Game 2 - Holiday Sale 2026») tienen vendedor «Epic Dev Test Account», `offerType` `OTHERS`, el **mismo** `namespace` y el mismo ítem, `offerMappings` y `catalogNs.mappings` vacíos y el precio en 0. Esos IDs son los del envoltorio y no los del juego, así que esta muestra no prueba ni descarta el cruce por ID de una semana normal. El catálogo del juego aparece solo en las direcciones de sus imágenes (`cdn1.epicgames.com/offer/0c05e0889c3e42a4be1d81077d6e653a/…`). La página sale del `productSlug` («skull-and-bones--deluxe-edition»). El título trae la edición y en IGDB es «Skull and Bones». La promoción iba del jueves 10 a las 16 UTC al jueves 17 a las 16 UTC.

## Goals / Non-Goals

**Goals:**

- Las reglas de suscripciones y de avisos, puras en `model/`, probadas sin base ni red: cobros, totales, vencimientos, qué copias se pueden vincular, qué avisar y a quién.
- Un aviso nunca sale dos veces: lo garantiza una restricción única en la base, no la memoria del cron.
- Ninguna corrida de tests ni de e2e puede mandar una notificación de verdad ni pedirle algo a Epic real.
- La migración solo suma tablas, columnas y un valor de enumerado.

**Non-Goals:**

- Lo que `proposal.md` deja fuera de alcance: mails, convertir monedas, seguir precios y borrar una suscripción.
- Las horas jugadas con cada suscripción: la spec de `main` sacó «Uso del mes».
- Avisar por notificación lo que sumó la sincronización de Steam: sigue en Tiendas (`05` §11).
- La sección «Avisos» de Tiendas del diseño: los avisos viven en Ajustes › Avisos, y Tiendas no cambia.
- Ver Suscripciones o Ajustes › Avisos sin conexión: no entran en la copia del dispositivo de `08`.
- Avisar de juegos gratis en otras tiendas que no sean Epic.
- Reintentar un aviso que no llegó porque el servicio de notificaciones del navegador falló (§8).

## Decisions

### 1. Pantallas y diferencias con el diseño

| Pantalla | Referencia | Diferencias |
|---|---|---|
| Suscripciones (PC y celu) | `design/Escritorio-Suscripciones.dc.html`, `design/Movil-Suscripciones.dc.html` | Sin la sección «Avisos» (días y «Por dónde te avisamos»): pasa a Ajustes › Avisos. Sin la línea de uso de cada suscripción («Este mes jugaste…» o «Se cobra una vez por año…»): en su lugar va la línea de sus juegos y «Vincular juegos» (§7). La tarjeta de resumen del vencimiento dice «Próximo vencimiento», como la spec, y no «Vence pronto». Se suman, sin diseño: «Editar» en cada suscripción, la ventana de agregar y editar (§5), «Terminar» dentro de la ventana de editar y «Reactivar» en cada terminada (§6). En «Terminadas», cada fila no es un link a «¿Lo tengo?»: muestra nombre, «hasta jun 2023», «1 juego que ya no tenés» y «Reactivar». En el celu, cada total por moneda va en su propia tarjeta, una debajo de otra, como en PC: el diseño del celu los juntaba en una sola sección «Pagás por mes». El precio de la lista lleva debajo su aclaración (spec «Precio con impuestos»). |
| Ajustes › Avisos (PC y celu), nueva | El panel «Avisos» de `design/Escritorio-Tiendas.dc.html` y `design/Movil-Tiendas.dc.html` (interruptores) y el de Suscripciones (días) | Una opción nueva de `SettingsNav`, «Avisos», entre «Estados y motivos» y «Cuenta». Tres bloques: «Este dispositivo» (§10), «Cuándo te avisamos» (los dos días, el de vencimiento en 7 y no en 30 como el prototipo) y «Qué te avisamos» (los interruptores). Los títulos son los de la spec: «Antes de agregar algo que ya tenés» (el diseño decía «comprar») y «Juegos que querés y están gratis»; «Antes de agregar…» viene apagado (el prototipo lo tenía prendido); «Bajadas de precio» va deshabilitado con la etiqueta «Próximamente». Cada interruptor es el `Toggle` de la app, con el interruptor a la izquierda y su aclaración debajo; en el diseño el texto iba a la izquierda y el interruptor a la derecha. |
| Ficha de un juego, copias | Sin diseño propio; la ventana de copias de `02` | Con el tipo «Suscripción», la ventana de agregar copia suma «¿De qué suscripción?». Cada copia Suscripción de la lista dice de cuál es y ofrece «Vincular» o «Cambiar» (§7). El `LostCopyDialog` suma el motivo «Salió del catálogo» (spec `copias`). La confirmación «Ya tenés Hades en Steam…» es el `ConfirmDialog` de `02` (§12). |

### 2. Rutas, acciones y cron

| Ruta | Contenido |
|---|---|
| `/subscriptions` | La pantalla de Suscripciones. `maxDuration = 20`, como las demás con base. Al abrirla, se ponen al día las suscripciones del usuario (§5). |
| `/settings/notices` | Ajustes › Avisos. `maxDuration = 20`. `useSettingsPage` suma `notices`. |
| `GET /api/cron/notices` | El cron diario de cobros y vencimientos, a las 10 de Argentina (§11). Solo con el `Authorization` correcto; devuelve cantidades, sin datos de nadie. `maxDuration = 60`. Se suma a `CRON_PATHS`. |
| `GET /api/cron/epic-free` | El cron diario de los gratis de Epic, a las 14 de Argentina (§11). Igual que el anterior. |

- **Server Actions** en `app/(app)/subscriptions/actions.ts`: agregar, editar, cambiar el precio, terminar, reactivar y vincular varias copias. En `app/(app)/settings/notices/actions.ts`: guardar los días, guardar un interruptor, guardar y quitar la suscripción del dispositivo y mandar la de prueba. En `app/(app)/games/[id]/actions.ts`: `linkCopySubscriptionAction`, y `addCopyAction` suma el campo `confirmed` (§12). Cada una valida con Zod (nombre con trim, moneda en mayúsculas, precio ≥ 0 con dos decimales, fechas `AAAA-MM-DD`, endpoint `https` o del servidor falso), llama al servicio y devuelve la pantalla actualizada.
- La comparación del secreto del cron pasa de la ruta de Steam a `security/cron-secret.ts`, que usan las tres rutas: así no se duplica. Es mover la función, sin cambiar su comportamiento.

### 3. Carpetas nuevas

Se proponen con este diseño y se crean al aprobarlo:

- Contexto `subscription`: `model/subscription/`, `service/subscription/`, `persistence/sql|mapper|repository/subscription/`, `components/subscription/`.
- Contexto `notification`: `model/notification/`, `service/notification/`, `persistence/sql|mapper|repository/notification/`, `components/notification/` (las secciones de Ajustes › Avisos).
- `adapter/epic/` (proveedor ya previsto en `CLAUDE.md`) y **`adapter/web-push/`**, un proveedor nuevo: el servicio de notificaciones de cada navegador (Google, Mozilla, Apple, Microsoft) se alcanza solo por ahí.
- `app/api/cron/notices/`, `app/api/cron/epic-free/` y `app/(app)/settings/notices/`. `app/(app)/subscriptions/` ya existe, con el `ComingSoon`.
- Los tests copian esa estructura; los e2e van en `tests/e2e/subscriptions.spec.ts` y `tests/e2e/notices.spec.ts`, con dos servidores falsos nuevos en `tests/e2e/support/` (§14).

Archivos nuevos en carpetas que ya existen: `model/device/push-option.ts`, `model/copy/owned-warning.ts`, `device/push-device.ts`, `app/sw-push.ts`, `security/cron-secret.ts`, `hooks/use-subscriptions.ts`, `hooks/use-push-device.ts` y `hooks/use-notice-settings.ts`.

### 4. Modelo de datos

Una sola migración, generada por drizzle-kit, **que solo suma**:

| Tabla | Cambio | Por qué |
|---|---|---|
| `subscription` (nueva) | `user_id`, `name`, `description` (vacía), `renews`, `price` (`numeric(14,2)`, vacío), `currency` (vacía), `period_months` (vacío), `next_charge_on` (vacío), `billing_day` (`smallint`, vacío), `started_on`, `expires_on` (vacío), `ended_on` (vacío), `created_at`, `updated_at` | Las dos clases de suscripción en una tabla: comparten nombre, historial y copias. Qué campos exige cada clase lo dice el modelo, como «precio con moneda» en `price_seen` |
| `copy` | Suma `subscription_id`, vacío, con referencia a `subscription` y `on delete set null` | De qué suscripción es una copia (§7) |
| enumerado `lost_reason` | Suma el valor `left_catalog` | «Salió del catálogo» (spec `copias`). `ALTER TYPE … ADD VALUE` solo suma: los valores que ya están no cambian |
| `user_settings` | Suma `charge_notice_days` (`not null default 3`), `expiry_notice_days` (`not null default 7`), `warn_before_adding_owned` (`not null default false`) y `notify_epic_free` (`not null default true`) | Los días y los interruptores (spec «Configuración de avisos», «Interruptores de avisos») |
| `push_subscription` (nueva) | `user_id`, `endpoint`, `p256dh`, `auth`, `created_at`, `updated_at`, única `(user_id, endpoint)` | Una fila por dispositivo con avisos activados (§10). La única es por usuario: dos cuentas en el mismo navegador comparten el `endpoint` y ninguna pisa la fila de la otra |
| `notification_log` (nueva) | `user_id`, `kind` (enumerado `notice_kind`: `charge` · `expiry` · `epic_free`), `notice_key`, `created_at`, `updated_at`, única `(user_id, kind, notice_key)` | Lo ya avisado: la única hace que un aviso salga una sola vez aunque el cron corra dos veces (§8) |

- Todas con `enableRLS()` y `user_id`. `subscription` lleva índice por `user_id`; en `push_subscription` y `notification_log` lo cubre su única, que empieza por `user_id`. `copy.subscription_id` lleva su índice.
- Los defaults hacen que las filas de `user_settings` que ya existen queden con los valores de la spec, sin SQL a mano.
- **Las corre Lucas desde su PC** (`npm run db:migrate`), antes de probar la vista previa del PR y antes de fusionarlo (`CLAUDE.md` §VI). Mientras el PR está abierto, `main` corre sobre la base migrada sin enterarse: nada de lo que usa cambió, y `main` nunca lee `left_catalog`.
- `period_months` es un `integer` y no un enumerado: «cada cuánto» es una cantidad de meses (1, 3, 6 o 12) que el modelo valida, y así el total por mes es una división.
- **`billing_day`** guarda el día del mes en que cobra. Sin él, un cobro del 31 de enero pasaría al 28 de febrero y desde ahí quedaría en 28 para siempre.

### 5. Suscripciones: reglas del modelo

En `model/subscription/`, funciones puras sobre `Subscription` (una unión: `renewing` o `prepaid`):

- **Validar** (`validateSubscription`): nombre no vacío (máx. 60 caracteres); una que se renueva exige moneda (`assertCurrencyCode` de `06`), período 1, 3, 6 o 12 y próximo cobro, y el precio es opcional (spec «Precio sin cargar»); una que no se renueva exige vencimiento posterior a `started_on`, y la descripción es opcional (máx. 80). Errores con nombre: `SubscriptionNameRequiredError`, `InvalidBillingPeriodError`, `ExpiryBeforeStartError`, etc.
- **Próximo cobro** (`settleCharge`): si `today` es posterior a `next_charge_on`, avanza de a un período hasta llegar a hoy o después, con el día `billing_day` recortado al último del mes (31 → 28 de febrero → 31 de marzo). El 18 nov todavía «Cobra el 18 nov» (hoy); el 19 pasa al 18 dic (spec «Pasó el cobro»).
- **Vencimiento** (`settleExpiry`): una que no se renueva y cuyo `expires_on` ya pasó termina con `ended_on = expires_on` (§6). Vence el 22 nov significa que se usa todo ese día.
- **Poner al día** (`settleSubscriptions`) junta las dos y la usan el cron (todas las cuentas) y la pantalla al abrirse (la del usuario): si el cron no corrió un día, la pantalla igual muestra el cobro correcto. El servicio escribe lo que cambió en una transacción.
- **Total por mes** (`monthlyTotals`): por moneda, de las activas que se renuevan, la suma de `price / period_months`; con precio vacío, esa moneda dice «Cargá el precio en la lista» y suma las demás. Se redondea a dos decimales solo al mostrar. Las que no se renuevan y las terminadas no suman.
- **Resumen**: el próximo cobro (el `next_charge_on` más cercano, con «En 13 días · te avisamos 3 días antes») y el próximo vencimiento (el `expires_on` más cercano de las que no se renuevan, «Faltan 17 días · no se renueva»).
- **Barra y «Vence pronto»** (`prepaidProgress`): la barra es lo que queda sobre el total, `(expires_on − hoy) / (expires_on − started_on)`, como en el diseño (70 días de un año, 19 %). «Vence pronto» y la barra en ámbar cuando faltan `expiry_notice_days` días o menos (spec «Faltan pocos días»). `started_on` es la fecha de alta, y en una que no se renueva se puede cambiar en la ventana («Desde»), para que la barra de un año pagado hace meses no arranque llena.
- **Formato del precio**: como «Dónde comprarlo» (`06`), con `priceParts` y el separador decimal del catálogo, sin `Intl` (por la hidratación) y sin separador de miles: «ARS 1000», «ARS 2000», «USD 12,50». Lo usan la pantalla y el aviso de cobro.

**Agregar y editar** van en una sola ventana (`Modal` de `02`): «¿Se renueva sola?» con «Sí, todos los meses o cada tanto» y «No, la pagué una vez» (ninguna marcada), y después los campos de esa clase. La moneda se elige con el `CurrencyPicker` de «Dónde comprarlo», con ARS y USD primero. El campo del precio lleva debajo, siempre visible y unido al campo con `aria-describedby`, «El precio final que te cobran, con impuestos» (spec «Precio con impuestos»); el de la lista también. El precio de una que se renueva se carga al agregarla y después se cambia en la lista, como en el diseño, y se guarda al salir del campo, con el aviso «Precio guardado». Por eso la ventana de editar no tiene precio: serían dos controles para lo mismo en una pantalla.

### 6. Terminar y reactivar

- **Terminar** está en la ventana de editar y pregunta con el `ConfirmDialog`: «¿Terminar Game Pass? Sus 2 juegos pasan a «Ya no lo tengo».» con «Sí, terminarla» y «Cancelar», como los demás `ConfirmDialog`. Guarda `ended_on = hoy` y marca cada copia vinculada y vigente con `lost_at = ended_on` y `lost_reason = subscription_ended`, en una transacción.
- **Al vencer** una que no se renueva pasa lo mismo, con `ended_on = expires_on`, cuando el cron o la pantalla la ponen al día (spec «Vence una prepaga»).
- **«Terminadas»** lista las que tienen `ended_on`: «Game Pass · hasta jun 2023» y «1 juego que ya no tenés», que cuenta las copias vinculadas marcadas por ese fin.
- **Las copias que marcó el fin** son las vinculadas con `lost_reason = subscription_ended` y `lost_at = ended_on`. Reactivar solo devuelve esas (spec «Volver a Game Pass»). Una copia que el usuario marcó a mano, por ejemplo con «Salió del catálogo», no vuelve: Hi-Fi Rush salió de Game Pass aunque Game Pass vuelva. No hace falta una columna más para recordarlas.
- **«Salió del catálogo»** marca la copia como cualquier otro motivo y no toca `subscription_id`: la copia sigue vinculada y figura en la ficha con su suscripción (spec `copias`, «Salió del catálogo»). En la lista de juegos de la suscripción no aparece, porque esa lista muestra las vigentes.
- **Reactivar** una que se renueva vacía `ended_on` y pone al día el próximo cobro. Una que no se renueva pregunta «¿Hasta cuándo?» con la fecha nueva, que tiene que ser posterior a hoy: si no, volvería a terminar sola al día siguiente.

### 7. Vincular copias

- `subscription_id` solo vale en una copia Suscripción: el modelo lo exige (`CopyNotSubscriptionError`), y el servicio comprueba que la copia y la suscripción sean del usuario y que la suscripción esté activa.
- **Desde la copia**, en la ficha: al agregar una copia Suscripción, «¿De qué suscripción?» lista las activas y «Ninguna», sin ninguna marcada. Cada copia Suscripción de la lista dice «Game Pass» o «Sin vincular», con «Vincular» o «Cambiar», que abre la misma elección. Así se vinculan también las copias que ya existían, cargadas antes de esta etapa o por la importación.
- **Desde la suscripción**: cada activa muestra sus juegos («2 juegos: Forza Horizon 5 y Ori», tres nombres y «y N más», cada uno link a su ficha) y, debajo, «Vincular juegos» si hay copias para vincular. La ventana lista las copias que devuelve `linkableCopies` (`model/subscription/linking.ts`): de tipo Suscripción, vigentes y sin `subscription_id`, ordenadas por título, con la tienda («Forza Horizon 5 · Game Pass»). Cada una es una casilla (`Checkbox` de `02`), ninguna tildada, y «Vincular» queda deshabilitado hasta tildar una. Se guardan todas en una transacción y el aviso dice «Vinculamos 2 juegos a Game Pass» (spec «Vincular varias»).
- **Sin copias para vincular** no hay botón, ni deshabilitado. Con juegos, la tarjeta muestra solo sus juegos; sin juegos, una sola línea dice qué hacer: «Sin juegos. Para vincular uno, agregale una copia de tipo «Suscripción» desde su ficha.» (spec «Nada para vincular»). Sin juegos pero con copias para vincular, «Sin juegos.» y el botón (spec «Sin juegos, con copias para vincular»). No se repite en cada tarjeta que no hay copias: el botón que falta ya lo dice.
- Las terminadas no ofrecen «Vincular juegos».
- La tienda de la copia no cambia: «Lo jugás con Game Pass» de «¿Lo tengo?» sigue saliendo de la tienda (`06`).

### 8. Avisos: qué se avisa, cuándo y una sola vez

`model/notification/due-notices.ts` decide, para un usuario y un día:

| Aviso | Cuándo | Clave (`notice_key`) | Texto (título · cuerpo) | Al tocarlo |
|---|---|---|---|---|
| Cobro | Activa, se renueva y `next_charge_on − charge_notice_days ≤ hoy ≤ next_charge_on` | `<id de la suscripción>:<next_charge_on>` | «Game Pass te cobra ARS 1000 en 3 días» · «El 18 nov». Sin precio cargado: «Game Pass te cobra en 3 días» | `/subscriptions` |
| Vencimiento | Activa, no se renueva y `expires_on − expiry_notice_days ≤ hoy ≤ expires_on` | `<id>:<expires_on>` | «Ubisoft+ vence en 7 días y no se renueva» · «El 22 nov» | `/subscriptions` |
| Gratis en Epic | §9 | `<namespace>:<id de la oferta>:<startDate>` | «Frostpunk está gratis en Epic Games hasta el jue 18 dic» · «Tocá para verlo en Epic» | La página del juego en Epic |

- **Una ventana y no un solo día.** El aviso corresponde el día que faltan los días configurados, pero si ese día el cron no corrió (Vercel no reintenta), sale al día siguiente con los días que faltan de verdad («te cobra ARS 1000 en 2 días»). Con 0 días, «te cobra … hoy». Los plurales son ICU, en los dos catálogos.
- **Hasta cuándo, en Epic:** el día de `endsAt` en la zona de la app, con el día de la semana abreviado («hasta el jue 18 dic»); el `endDate` de las 15 UTC del jueves es el jueves 18 a las 12 de Argentina. Si `endsAt` cae a medianoche en punto de Argentina, se toma el día anterior, que es el último que se puede reclamar.
- **Una sola vez.** Antes de mandar, el servicio inserta la fila en `notification_log` con `on conflict do nothing` y manda solo si la insertó. Una segunda corrida el mismo día, o el día siguiente dentro de la ventana, no la inserta y no manda nada. Cambiar los días después de avisado no repite el aviso de ese cobro, porque la clave es el cobro y no el día.
- **Epic tiene su propio cron** (§11), a las 14: los gratis cambian a las 12 y así se avisan el mismo día. Usa la misma clave, el mismo `claim` y el mismo envío.
- **Primero se anota y después se manda.** Si el servicio de notificaciones del navegador falla, ese aviso no se reintenta: la spec pide «una sola vez», y un duplicado molesta más que un aviso perdido (Risks).
- **Sin dispositivos no se anota nada.** Un usuario sin `push_subscription` no recibe avisos; si los activa dentro de la ventana, le llegan los que todavía correspondan.
- **Idioma:** el de `user_settings.locale`, o español si no eligió (a la hora del cron no hay navegador). Los textos salen de los catálogos con el traductor del servidor de `03`, en `notices.*`.

### 9. Juegos gratis de Epic

**Adapter `adapter/epic/`**: `listPromotions()` pide el endpoint (§Context) con `country=AR` y `locale=en-US`, con un tiempo máximo de 8 s como Steam, y devuelve `EpicPromotion` de `model/notification/epic-free.ts`: `offerId`, `namespace`, `itemIds`, `title`, `offerType`, `storeUrl` y las promociones vigentes (`startsAt`, `endsAt`, `paidPercentage`). `storeUrl` lo arma el mapper con el `pageSlug` de `productHome` o, si no hay, con el `productSlug` (§Context); sin ninguno, `https://store.epicgames.com/free-games`, la página de los gratis. Un DTO con Zod valida solo lo que se usa; un elemento con otra forma se descarta sin tirar abajo el resto. Timeout, 4xx, 5xx o una respuesta sin `data.Catalog.searchStore.elements` se convierten en `EpicUnavailableError`. `country=AR` es una constante: la app es de una persona en Argentina y las promociones de Epic casi siempre son mundiales.

**Qué está gratis** (`freeNow(promotions, now)`, puro, con el instante de `clock`): ofertas que no son `ADD_ON`, con alguna promoción de `paidPercentage = 0` y `startsAt ≤ now < endsAt`. Las próximas y los «Mystery Game» quedan afuera hasta que estén vigentes.

**Qué juego de IGDB es** (`service/notification/epic-free-service.ts`), una vez por corrida y no por usuario (son 2 a 4 juegos por semana):

1. **Por ID**, un solo pedido para todos los gratis: `findByExternalIds("epic", …)` del adapter de IGDB (fuente 26) con `epicIdCandidates`, en orden y sin repetir: el `namespace`, los `items[].id`, el `id` de la oferta y, como un intento más, el catálogo de las direcciones de `keyImages` (`cdn1.epicgames.com/offer/<namespace>/…`), que en los gratis de fiestas es el único rastro del juego. Es frágil: si Epic cambia sus direcciones, solo se pierde este intento. Vale el primer candidato que cruza, y `getGamesData` da su id base.
2. **Por título**, los que no cruzaron: antes de buscar se le saca la edición al título con `withoutEdition` de `04` («Deluxe», «Digital Deluxe», «Gold», «Ultimate», «Complete», «Definitive», «Game of the Year», «GOTY», «Premium», «Standard», «Special» o «Enhanced» seguidas de «Edition», y «GOTY» o «Complete» solas), y se busca el juego base: «Skull and Bones Deluxe Edition» se busca como «Skull and Bones». Sin edición, el título entero. Con `searchMany` (un pedido para todos) y `matchByTitle` de `04`: solo cruza una única clave idéntica. `matchByTitle` no saca ediciones por su cuenta, y en la importación lo encontrado sin la edición nunca cruza solo porque el usuario elige qué ficha guardar (`04` §7); acá se compara por id base, así que la edición y el juego base dan lo mismo.
3. Se compara por id base de IGDB, como `markSearchResults` de `06`: una edición cuenta como el juego.

**A quién se avisa** (`epicFreeNotices`, puro): por cada usuario con `notify_epic_free`, cada juego de la biblioteca en «Quiero jugarlo» o «Backlog» (por `system_key`) sin copia propia vigente (`isOwned` de `06`) cuyo id base de IGDB es el de un gratis. Un juego cargado a mano, sin IGDB, cruza si su título normalizado (`normalizeText`) es igual al de Epic. Copias Familia y Suscripción no cuentan como propias (spec «Lo juega por suscripción»).

Si Epic falla, no hay avisos de gratis ese día; si falla IGDB, los gratis quedan sin cruzar y solo avisan los juegos cargados a mano. Las dos cosas se registran, y los avisos de cobros y vencimientos, que son de otro cron, no se enteran.

### 10. Web Push

**Claves VAPID.** Un par generado una vez con `npx web-push generate-vapid-keys --json`. La pública va en `NEXT_PUBLIC_VAPID_PUBLIC_KEY` (la necesita el navegador para suscribirse); la privada en `VAPID_PRIVATE_KEY`, y `VAPID_SUBJECT` es un `mailto:` de contacto que exige el protocolo. Van en variables y no en el código porque el repo es público y el mail es de Lucas. **El mismo par en Production y Preview**: comparten la base, y una suscripción hecha con una clave pública solo acepta envíos firmados con su privada.

**El dispositivo** (`device/push-device.ts`, solo lo usa el hook): lee `Notification.permission`, pide permiso **recién al tocar «Recibir avisos en este dispositivo»** (spec «Activar en el celu»), se suscribe con `registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey })` sobre el service worker de `08`, y se desuscribe. `use-push-device.ts` guarda el resultado con las acciones y, cada vez que se abre Ajustes › Avisos con permiso dado, vuelve a guardar la suscripción actual: si el navegador la renovó, la fila se actualiza por `endpoint`.

**El bloque «Este dispositivo»** de Ajustes › Avisos sale de `pushOption`, puro, en `model/device/push-option.ts`, a partir de soporte, iPhone, app instalada, permiso, suscripción y si hay claves:

| Opción | Cuándo | Qué se ve |
|---|---|---|
| `notConfigured` | Falta la clave pública | «Los avisos todavía no están configurados en esta app.» |
| `iosInstall` | iPhone o iPad sin la app instalada | «En iPhone, las notificaciones solo funcionan con la app instalada.» y el link «Instalar la app» a la sección de Ajustes › Cuenta (spec «iPhone sin instalar») |
| `unsupported` | Sin `PushManager` ni service worker | «Este navegador no permite notificaciones. Probá con otro o instalá la app.» |
| `denied` | Permiso negado | «Bloqueaste las notificaciones de Ludoteca. Para recibir avisos, permitilas para este sitio desde la configuración del navegador.» (spec «Permiso negado») |
| `off` | Se puede y no está activada | «Recibir avisos en este dispositivo» |
| `on` | Activada | «Este dispositivo recibe los avisos», «Mandar una de prueba» y «Dejar de recibirlos acá» |

**Cuando falla el navegador.** `device/push-device.ts` convierte lo que tira el navegador al suscribirse en errores con nombre, y el hook los registra con el logger y los muestra con su propio texto, para que una falla se pueda diagnosticar desde la pantalla y la consola:

| Error | Cuándo | Qué se ve |
|---|---|---|
| `PushDeviceUnavailableError` | El service worker no estuvo listo en 10 s (por ejemplo, una vista previa con Vercel Authentication, que lo bloquea) | «El navegador no pudo preparar los avisos en este dispositivo. Recargá la página y probá de nuevo.» |
| `PushKeyRejectedError` | El navegador rechazó la clave pública (`InvalidAccessError`, o `InvalidCharacterError` al pasarla a bytes) | «Los avisos no están bien configurados en Ludoteca, así que no se pueden activar. No es un problema de tu dispositivo.» El usuario no puede hacer nada con la clave: el detalle del navegador va solo al log. |
| `PushServiceFailedError` | Falló el servicio de notificaciones del navegador (`AbortError`) | «Falló el servicio de notificaciones del navegador. Probá de nuevo en un rato o con otro navegador.» |
| Cualquier otro | | El texto del servidor, si mandó uno; si no, el de la acción: «No pudimos activar los avisos en este dispositivo. Probá de nuevo.», «No pudimos dejar de mandarte avisos a este dispositivo. Probá de nuevo.» o «No pudimos mandar la notificación de prueba. Probá de nuevo.» |

`config/env.ts` rechaza una clave VAPID con comillas o espacios, y si alguna variable VAPID está cargada pero mal, el log del servidor dice cuál y por qué, sin su valor, una vez por instancia; sin ninguna, los avisos están apagados a propósito y no registra nada.

**Ningún dispositivo.** Arriba de Ajustes › Avisos, si el usuario no tiene ninguna fila en `push_subscription`, un `Notice` ámbar dice «Todavía no activaste los avisos en ningún dispositivo: no te va a llegar ninguno» (spec «Ningún dispositivo»). Lo decide el servidor, que sabe de todos los dispositivos; desaparece al activar uno.

**El envío** (`adapter/web-push/`): con la librería `web-push`, `generateRequestDetails` cifra el contenido (`aes128gcm`) y firma con VAPID; el pedido lo hace el adapter con `fetch` y un tiempo máximo de 8 s, como los demás, así MSW lo intercepta en los tests. `TTL` de 24 h: un aviso de hace dos días ya no sirve. Respuestas: `201` enviado; `404` o `410` → `PushSubscriptionGoneError` y el servicio borra esa fila; lo demás (`403` por claves que no coinciden, `429`, `5xx`, tiempo agotado) → `PushDeliveryError`, que se registra. Al usuario se le manda a todos sus dispositivos.

**Hosts permitidos.** El servidor solo guarda y solo manda a un `endpoint` `https` cuyo host termina en uno de `WEB_PUSH_ALLOWED_HOSTS` (por defecto `fcm.googleapis.com`, `push.services.mozilla.com`, `push.apple.com` y `notify.windows.com`, los de Chrome, Firefox, Safari y Edge). Sin esto, cualquiera con sesión podría hacer que el servidor mande pedidos a una dirección cualquiera. Un host `localhost` o `127.0.0.1` puede ser `http`, pero solo si está en la lista, y solo los e2e lo ponen (§14).

**El service worker**: `sw.ts` suma los eventos `push` (muestra la notificación con el ícono de la app y `tag` = la clave del aviso) y `notificationclick` (para una ruta de la app, enfoca una ventana abierta o abre una; para Epic, abre la página del juego en una pestaña nueva). Lo que decide cada uno vive en `app/sw-push.ts`, puro, como `sw-routes.ts`, y solo acepta rutas de la app o direcciones `https://store.epicgames.com/`: un contenido con otra dirección abre la app.

**La prueba** («Mandar una de prueba») manda «Las notificaciones de Ludoteca andan» solo a ese dispositivo y no anota nada en `notification_log` (spec «Notificación de prueba»). Sirve para que Lucas compruebe en producción que las claves están bien.

### 11. Los crons de avisos

`vercel.json` queda con tres crons, cada uno una vez por día:

| Cron | Ruta | Expresión (UTC) | Llega en Argentina | Qué hace |
|---|---|---|---|---|
| Steam (`05`) | `/api/cron/steam-sync` | `0 9 * * *` | 6:00 a 6:59 | Sin cambios |
| Cobros y vencimientos | `/api/cron/notices` | `0 13 * * *` | 10:00 a 10:59 | `noticeService.runSubscriptions()` |
| Gratis de Epic | `/api/cron/epic-free` | `0 17 * * *` | 14:00 a 14:59 | `noticeService.runEpicFree()` |

- **Argentina no cambia de hora**, así que la hora UTC fija da siempre la misma hora local. En Hobby cada cron corre en cualquier minuto de la hora configurada: la mañana queda dentro de «entre las 9 y las 11 h» y Epic dentro de «entre las 13 y las 15 h» (spec «Hora del aviso», «Hora del aviso de Epic»). Ninguno llega de noche.
- **Por qué Epic a las 14:** los gratis de la semana cambian los jueves a las 15 UTC (12 de Argentina). A las 10 se avisarían recién el viernes; a las 14 llegan el mismo jueves, con casi siete días por delante. Los diarios de diciembre van de 16 UTC a 16 UTC (13 a 13 de Argentina): a las 10 quedarían 3 horas para reclamarlos; a las 14 quedan casi 23.
- **Por qué los cobros siguen a las 10:** es la hora que pidió Lucas para empezar el día sabiendo qué le cobran; no depende de Epic.
- **Límites de Hobby:** hoy, 100 crons por proyecto, cada uno a lo sumo una vez por día y con precisión de ±59 min; una expresión más frecuente falla al desplegar. Solo corren en producción, sin reintentos, y Vercel manda `Authorization: Bearer <CRON_SECRET>` a los tres. Con tres crons, el proyecto ya no entraría en el límite viejo de 2 por cuenta (Risks).
- **Separados y no sumados.** Cada uno tiene su hora, su `maxDuration` de 60 s, su log y su botón **Run** en Vercel, y la falla de uno no corta a los otros. Juntar dos obligaría a correr uno a una hora que no le sirve.
- **`runSubscriptions()`**, en este orden: pone al día las suscripciones de todos (§5); por cada usuario con dispositivos, arma sus avisos de cobro y vencimiento (§8), los anota y los manda. Sin claves VAPID (`findWebPushEnv` vacío) igual pone al día y no manda nada.
- **`runEpicFree()`**: pide los gratis de Epic y los cruza con IGDB una vez (§9); por cada usuario con dispositivos y el interruptor prendido, arma sus avisos de Epic, los anota y los manda. No pone al día las suscripciones: eso es de la mañana.
- Los dos devuelven cuántos usuarios revisaron, cuántos avisos mandaron y cuántos envíos fallaron, y comparten el armado por usuario, el `claim` y el envío, para no duplicar código.

### 12. Aviso antes de agregar algo que ya tenés

- `ownedCopyWarning({ copies, warnDuplicate }, newKind, enabled)` en `model/copy/owned-warning.ts`: si el interruptor está prendido, «Avisar si está repetido» del juego no está apagado, la copia nueva es propia (`isOwnCopyKind`) y el juego ya tiene una copia propia vigente, devuelve esa copia (la misma que elegiría `ownershipVerdict`); si no, nada (spec «Juego con el aviso de repetido apagado»).
- `warnDuplicate` se lee **antes** de agregar: al guardar una copia propia nueva, `addCopy` lo vuelve a prender (`06`), así que leerlo después diría siempre «prendido».
- `addCopy` del servicio de copias recibe `confirmed`. Sin confirmar y con aviso, no guarda y devuelve `{ kind: "needs_confirmation", copy }`; la ficha abre «Ya tenés Hades en Steam (comprado, nov 2021). ¿Lo agregás igual?» con «Sí, agregarla» y «Cancelar». Sin fecha, «(comprado)».
- **Solo al agregar a mano**, desde la ficha, que es donde se agrega una copia a un juego que ya está: «Agregar juego» con un juego que ya está lleva a la ficha (`02`). La importación (`confirmation-writer.ts`) y la sincronización de Steam (`steam-sync-writer.ts`) no pasan por `addCopy` del servicio y no preguntan (spec «Importación»).

### 13. Ajustes › Avisos

- Tres bloques en este orden, porque sin un dispositivo los otros dos no sirven de nada: «Este dispositivo» (§10), «Cuándo te avisamos» y «Qué te avisamos».
- **Días**: «Días antes de cada cobro» y «Días antes de que algo venza», de 0 («el mismo día») a 60, enteros (`MIN_NOTICE_DAYS`, `MAX_NOTICE_DAYS`, `NoticeDaysOutOfRangeError`). Se guardan al salir del campo, con «Avisos guardados» o «Ya estaba así».
- **Interruptores** con el `Toggle` de Radix de `02`: «Antes de agregar algo que ya tenés» («Te preguntamos antes de sumar una copia de un juego que ya es tuyo.»), «Juegos que querés y están gratis» («Por ejemplo, los gratis de la semana de Epic Games.») y «Bajadas de precio», deshabilitado con la etiqueta «Próximamente». Cada cambio guarda al instante y avisa «Aviso prendido» o «Aviso apagado».
- `SettingsNav` suma «Avisos»; `useSettingsPage` pasa a devolver `statuses`, `notices` o `account`.
- En la pantalla de Suscripciones, el resumen del próximo cobro dice «te avisamos 3 días antes» con los días de los ajustes, y no hay otro control de avisos.

### 14. Variables y servidores falsos en los e2e

Variables nuevas en `config/env.ts`, cada grupo aparte como Steam (sin ellas, el resto de la app anda):

| Variable | Grupo | Default |
|---|---|---|
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Web Push (pública, se fija al compilar) | — |
| `VAPID_PRIVATE_KEY` | Web Push | — |
| `VAPID_SUBJECT` | Web Push | — |
| `WEB_PUSH_ALLOWED_HOSTS` | Web Push | Los cuatro servicios de §10 |
| `EPIC_FREE_GAMES_URL` | Epic | El endpoint real |

**Las variables de los e2e pisan todas las de Web Push y Epic.** Next no reemplaza una variable que ya viene del proceso con la de `.env.local`, así que lo que define `APP_ENV` gana, al compilar y al arrancar. `APP_ENV` suma:

- `NEXT_PUBLIC_VAPID_PUBLIC_KEY` y `VAPID_PRIVATE_KEY`: un par generado solo para los e2e y versionado en `constants.ts` (como `clave-steam-e2e`; no firma nada real).
- `VAPID_SUBJECT: "mailto:e2e@ludoteca.test"`.
- `WEB_PUSH_ALLOWED_HOSTS: "127.0.0.1"`: aunque algo se colara, el servidor se niega a mandar a cualquier otro host.
- `EPIC_FREE_GAMES_URL`: el servidor falso de Epic.
- `CRON_SECRET: "secreto-cron-e2e"`, para llamar al cron desde el e2e sin leer el de `.env.local`.

**Un test de Vitest lo cuida**: `config/env.ts` exporta las claves de los esquemas de Web Push y de Epic, y `tests/config/e2e-env.test.ts` falla si `APP_ENV` no define alguna. Así, una variable nueva de esos grupos no puede quedar leyéndose del `.env.local` de Lucas en una corrida local.

Son tres barreras para que un e2e nunca mande una notificación de verdad: la base de los e2e es PGlite y no tiene los dispositivos de Lucas, el único host permitido es el servidor falso, y las claves VAPID son de prueba (un servicio real rechazaría la firma).

**Servidores falsos nuevos** en `tests/e2e/support/`, arrancados por `playwright.config.ts` como los de IGDB y Steam:

- `push-server.mts` (`PUSH_PORT`): recibe `POST /push/<id>` y responde `201`, o `410` si el e2e lo pidió para ese id; `GET /__test/pushes` dice cuántos recibió cada id. No descifra el contenido: el texto se prueba en el servicio, antes de cifrar.
- `epic-server.mts` (`EPIC_PORT`): sirve `/freeGamesPromotions` con la forma real (§Context) y `POST /__test/free-games` cambia qué está gratis.
- `tests/e2e/support/push.ts`: con `addInitScript`, reemplaza el permiso y el `pushManager` del navegador por uno que devuelve una suscripción con `endpoint` en el servidor falso, o que niega el permiso. Los e2e corren con el service worker bloqueado (`08`), así que sin esto no hay suscripción posible.
- El servidor falso de IGDB devuelve Frostpunk al buscarlo por título, como cualquier búsqueda.

### 15. Dependencias nuevas

- **`web-push` (4.0.0, MPL-2.0)**: cifrar el contenido (RFC 8291) y firmar con VAPID (RFC 8292) a mano es fácil de hacer mal y difícil de probar. Es la librería de referencia de Web Push en Node y no tiene dependencias nativas. Se usa solo `generateRequestDetails` y `generateVAPIDKeys`, y el envío lo hace el adapter con `fetch`. La licencia MPL obliga a publicar cambios a sus propios archivos, que no se tocan.
- **`@types/web-push`** (desarrollo): la librería no trae tipos.

No se suma nada para Epic: es un `fetch` con Zod.

### 16. Tests

- **Modelo:** cobro (fin de mes, varios períodos atrasados), totales (spec «Mensual más anual», «Dos monedas», «Precio sin cargar»), barra y «Vence pronto», `linkableCopies`, fin y reactivación (con «Salió del catálogo»), `due-notices` (ventana, 0 días, con y sin precio, clave), `freeNow` (50 % y 0 % a la vez, próximas, `ADD_ON`, fechas en el borde), «hasta el jue 18 dic», `epicFreeNotices` (los tres escenarios de la spec), `ownedCopyWarning`, `pushOption` y `sw-push`.
- **Servicio:** con repositorios y adapters falsos y `clock` fijo: «Tres días antes», «Cobro sin precio», «Siete días antes», «Hora del aviso», que no se repite en una segunda corrida, dispositivos que se borran con `410`, Epic caído sin cortar los cobros, vincular varias, terminar y reactivar.
- **Repositorio:** contra PGlite con las migraciones reales, con «el usuario A no ve ni cambia nada del B» en `subscription`, `push_subscription`, `notification_log` y los métodos nuevos de copias y ajustes, y la única de `notification_log`.
- **Adapters con MSW:** Epic (la respuesta de ejemplo, `promotions: null`, la página del juego, forma rota, timeout, 5xx) y Web Push (`201`, `410`, `403`, timeout, encabezados `TTL` y `Content-Encoding: aes128gcm`).
- **Rutas de los crons:** sin secreto, secreto incorrecto y correcto, como la de Steam, para las dos nuevas.
- **E2e** a 390 y 1440 px, con los de idioma en inglés (`@i18n`): `subscriptions.spec.ts` (cargar las dos clases, totales, precio en la lista, vincular desde la ficha y con «Vincular juegos», terminar y reactivar, «Salió del catálogo») y `notices.spec.ts` (Ajustes › Avisos: ningún dispositivo, activar y la de prueba, desactivar, permiso negado, iPhone sin instalar, los interruptores, «Ya tenés Hades en Steam…»; y los crons: un cobro a 3 días y un gratis de Epic llegan una sola vez aunque cada cron corra dos veces).

## Risks / Trade-offs

- **[Epic cambia o corta el endpoint, que no es oficial]** → El adapter lo convierte en `EpicUnavailableError`, el cron sigue con los demás avisos y el log lo dice. La dirección es una variable, así que se cambia sin tocar código.
- **[El título de Epic no es el de IGDB]** → Se prueba entero y sin la edición, y solo cruza un único resultado idéntico. Un juego con otro nombre en Epic («Skull and Bones: Pirate Edition», un subtítulo distinto) no avisa: se pierde un aviso, pero nunca se avisa de un juego equivocado.
- **[Epic no trae `pageSlug` para un juego]** → El aviso abre la página de los gratis de Epic, donde el juego está.
- **[Se anota antes de mandar: si el servicio del navegador falla, el aviso se pierde]** → Es la elección de «una sola vez». La falla queda en el log del cron.
- **[Vercel no reintenta un cron]** → La ventana de §8 manda al día siguiente lo que no salió, y la pantalla pone al día las suscripciones al abrirse. Un gratis de Epic que dura un solo día y cae justo el día que el cron de las 14 falló, se pierde.
- **[En iPhone, si la app se desinstala o se cambia de celu, el `endpoint` deja de servir]** → El servicio de Apple responde `410` y la fila se borra. Mientras tanto, Ajustes › Avisos puede no decir «ningún dispositivo» aunque ninguno reciba: se corrige solo con el primer envío.
- **[Un cron llega a las 10:59 o a las 14:59, y no en punto]** → Es la precisión de Hobby; sigue dentro de la ventana de la spec.
- **[Epic cambia la hora en que rota los gratis]** → Con la hora de hoy (12 de Argentina) quedan 2 horas de margen. Si los rotara después de las 14, el aviso llegaría al día siguiente, como antes; se corrige moviendo la expresión del cron, sin tocar código.
- **[El límite de crons de Hobby cambió más de una vez]** → Hoy son 100 por proyecto. Si volviera a ser de 2 por cuenta, el de Epic se suma al final de la ruta de cobros (y se avisa a las 10, como en la primera versión de este diseño); los servicios ya están separados y no cambian.
- **[`ALTER TYPE … ADD VALUE` en Postgres no se puede usar dentro de la misma transacción que lo agrega]** → La migración solo lo agrega; el valor se usa recién desde la app.

## Migration Plan

1. La migración (§4) se genera con `npm run db:generate` en la tarea del modelo de datos. **Lucas la corre desde su PC** con `npm run db:migrate` antes de probar la vista previa del PR, y el PR lo avisa.
2. Lucas genera las claves VAPID y las carga en su `.env.local` y en Vercel (Production y Preview), cuando lo pide la tarea (`docs/configuracion-externa.md`, etapa 09).
3. Al fusionar, Vercel registra los dos crons nuevos de `vercel.json` en producción. Se prueban con **Run** en Settings → Cron Jobs y con «Mandar una de prueba» en el celu.
4. **Vuelta atrás:** revertir el PR. Las tablas y columnas nuevas quedan sin usar y no molestan a la versión anterior; se borran, si hace falta, en un PR posterior. El valor `left_catalog` no se puede sacar de un enumerado sin recrearlo, y la versión anterior no conoce ese motivo: antes de revertir, las copias marcadas con «Salió del catálogo» se pasan a «Otro».
