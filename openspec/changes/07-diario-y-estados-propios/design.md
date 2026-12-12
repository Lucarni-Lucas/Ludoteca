# Design

## Context

La motivación está en `proposal.md` (Why) y los comportamientos en `specs/diario`, `specs/estados-propios`, `specs/resena-y-etiquetas`, `specs/puntaje` y `specs/biblioteca`. Lo que condiciona el cómo:

- **El diario ya existe a medias.** `journal_entry` guarda solo cambios de estado (`kind = status_change`, con `from_status_id` y `to_status_id` obligatorios), escritos por `writeStatusChange` en la misma transacción que el estado. No hay pantalla que lo muestre.
- **Los estados ya tienen grupo fijo, color, posición y `system_key`** (`model/status/status.ts`), se crean al primer uso (`listStatuses`) y se muestran con el nombre por defecto del idioma si no se renombraron (`hasDefaultName`, `03` design.md §8). No hay columna para desactivar ni para borrar.
- **La importación ya está preparada para estados desactivados:** usa `activeStatusesOf` y `ignInactive` en `model/import/review.ts`, pero hoy `activeStatusesOf` devuelve todos («Hasta la `07` todos los estados son activos»).
- **Horas jugadas:** `playedHours` en `model/game/library-game.ts` toma el total a mano o la suma de las copias; el comentario ya dice que `07` suma las sesiones. `hasPlayedHours` decide si un juego tiene horas para mostrar, filtrar y ordenar.
- **La biblioteca entera viaja al navegador** (`decisiones.md` §2) y se filtra en memoria con `model/game/filters.ts`; la URL guarda los filtros (`filter-params.ts`).
- **La tarjeta de la biblioteca es un link entero** (`GameCard`): no se le puede meter un botón adentro sin anidar elementos interactivos.
- **Ya hay un popover nativo** (`HelpTip`, con el atributo `popover`), sin Radix.
- **`scoreLabel` devuelve textos en español** desde el modelo y tiene tests que los fijan (`tests/model/game/score.test.ts`). Nada la usa en la interfaz todavía.
- **`user_settings`** existe desde `03` con el idioma, una fila por usuario creada al primer guardado.
- **`decisiones.md` está atrasado respecto de las specs:** todavía habla de `asks_reason`, de cambiar el color de un estado, de horas, progreso y «hasta dónde llegó» en el formulario, de renombrar las etiquetas del puntaje y de las tablas `tag`, `game_tag` y `score_label`. Las specs de esta etapa mandan; la tarea de cierre lo actualiza.

## Goals / Non-Goals

**Goals:**

- Un diario que se lee en la ficha y que guarda en la misma tabla lo anotado y los cambios de estado.
- Una sola regla de horas jugadas, en el modelo, que usan la tarjeta, la ficha, los filtros, el orden y el formulario de abandono.
- Estados y motivos editables sin perder la historia: lo que se borra o se quita sigue nombrado en el diario.
- Las etiquetas libres y su filtro calculados en el navegador, sobre la biblioteca que ya está cargada.
- Ningún test existente modificado salvo el caso del puntaje (§13), con el «sí» de Lucas.

**Non-Goals:**

- Cambiar el color de un estado, el formulario al pausar, los campos «Progreso (%)» y «Hasta dónde llegaste», y renombrar las etiquetas del puntaje (salieron de las specs; el último quedó en `docs/ux-pendientes.md`).
- Editar un cambio de estado del diario, o cambiar después los motivos de un abandono. Borrarlo sí se puede (§4).
- Reordenar los motivos.
- Estadísticas sobre el diario (`decisiones.md` §8).
- Renombrar una etiqueta en todos los juegos a la vez.

## Decisions

### 1. Pantallas y diferencias con el diseño

| Pantalla | Referencia | Diferencias |
|---|---|---|
| Ficha del juego (PC) | `design/Escritorio-Juego.dc.html` | El botón del diario dice «Anotar en el diario» (el diseño decía «Registrar sesión») y abre un diálogo con fecha, tiempo jugado y texto (§4). Cada entrada anotada lleva «Editar» y «Borrar»; los cambios de estado, solo «Borrar» (§4). El encabezado dice «Diario · 9 sesiones · 18 h» solo si hay sesiones; si no, «Diario». Una entrada de otro año muestra el año («3 MAR 2024»). La reseña se guarda con un botón «Guardar reseña» (§9). Las etiquetas, como en el diseño, con «Etiqueta» para agregar, sugerencias debajo del campo y una «×» para quitar cada una (§10). «Tu puntaje» muestra la etiqueta del rango solo con el interruptor prendido (§11). Lo que ya agregaron `02` a `06` (copias, «Avisar si está repetido», «Dónde comprarlo», administración) sigue igual. |
| Ficha del juego (celu) | `design/Movil-Juego.dc.html` | Las mismas. Las etiquetas van debajo del título, como en PC (el diseño del celu no las tenía). |
| Cambiar estado (PC y celu) | `design/Escritorio-Estado.dc.html`, `design/Movil-Estado.dc.html` | El formulario aparece solo para «Abandonado» y **después** de guardar el estado, en la misma ventana (§7): «¿Por qué lo dejás?», los motivos y la nota, con «Saltear» y «Guardar». Sin «Horas jugadas» (se guardan solas), «Progreso (%)» ni «Hasta dónde llegaste». Sin el botón «Otro» junto a los motivos: se agregan en Ajustes. Los estados desactivados no se ofrecen, salvo el actual del juego. Se mantiene el link «Editar o crear estados», que lleva a Ajustes › Estados y motivos. |
| Ajustes › Estados y motivos (PC y celu) | `design/Escritorio-Estados.dc.html`, `design/Movil-Estados.dc.html` | Sin selector de color: el punto muestra el color del grupo y no es un botón. En lugar de arrastrar, «Subir» y «Bajar» por estado (§6). El ojo pasa a ser «Desactivar»/«Activar» (`aria-pressed`), con el nombre tachado y el punto apagado como en el diseño. Los estados propios llevan, además de «TUYO», «Borrar», que con juegos pregunta a qué estado pasan (§6). Los de fábrica renombrados llevan en ese lugar «Restaurar nombre», con un ícono de flechas en círculo (§6). La sección de motivos se llama «Motivos para dejar un juego» y dice que aparecen al pasar un juego a «Abandonado», con el nombre actual de ese estado (§17); cada motivo se renombra en su campo y se quita con la «×». El texto de arriba dice «Renombralos, reordenalos, desactivalos o creá nuevos…», sin «cambiales el color». La pista de Dejado («Pide motivo al guardar») pasa a «Abandonado pide motivo», también con el nombre actual. |
| Ajustes › Cuenta | No está en el diseño | El interruptor «Mostrar etiqueta del puntaje» (el `Toggle` de `02`) debajo del idioma. |
| Biblioteca, tarjeta | `design/Main.dc.html` | El ícono «i» de un juego abandonado con al menos un motivo, y su ventanita pegada al ícono con solo los motivos (§8). La etiqueta del puntaje, con el interruptor prendido, después del puntaje tal como se ve hoy: «9.8/10 · Excelente» (§11). |
| Biblioteca, filtros (PC y celu) | `design/Main.dc.html`, `design/Movil-Filtros.dc.html` | Un filtro «Etiquetas» nuevo, con el mismo `OptionFilter` y la cantidad de juegos por etiqueta, después de «Marcas». No aparece si ninguno de los juegos que se ven tiene etiquetas. |
| Agregar juego | `design/Escritorio-Agregar.dc.html`, `design/Movil-Agregar.dc.html`, `design/Movil-AgregarManual.dc.html` | Un campo «Nota (opcional)» al final del formulario, desde IGDB y a mano. |

### 2. Rutas y acciones

| Ruta | Cambio |
|---|---|
| `/games/[id]` | Suma el diario (`journalService.listForGame`), los motivos activos, las etiquetas usadas por el usuario (para sugerir) y `showScoreLabel`. |
| `/library` | Suma `showScoreLabel`. Las etiquetas y la información de abandono ya vienen en cada `LibraryGame` (§3). |
| `/settings/statuses` (nueva) | Ajustes › Estados y motivos. `SettingsNav` la pone primera, como el diseño; `/settings` sigue llevando a Cuenta. Trae también cuántos juegos tiene cada estado, para la ventana de borrar (§6). |
| `/settings/account` | Suma el interruptor del puntaje. |
| `/import` | Pasa a la pantalla solo los estados activos. |

**Server Actions:**

- `app/(app)/games/[id]/actions.ts`: `addJournalEntryAction`, `updateJournalEntryAction`, `removeJournalEntryAction`, `noteAbandonAction`, `saveReviewAction`, `addTagAction`, `removeTagAction`. Refrescan la ficha y la biblioteca, como las demás de la ficha (`runGameAction`).
- `app/(app)/settings/statuses/actions.ts` (nuevo): `renameStatusAction`, `restoreStatusNameAction`, `moveStatusAction`, `setStatusActiveAction`, `createStatusAction`, `removeStatusAction` (con el estado al que pasan sus juegos, si tiene), `addReasonAction`, `renameReasonAction`, `removeReasonAction`. Refrescan todo el layout de `(app)` (`revalidatePath("/", "layout")`): los estados se ven en la biblioteca, la ficha, agregar e importar.
- `app/(app)/settings/account/actions.ts`: `setShowScoreLabelAction`. También refresca el layout, así la biblioteca y las fichas ya lo muestran al volver, sin recargar.
- `app/(app)/add/manual-game-schema.ts`: el esquema de alta suma `note`, opcional.

### 3. Modelo de datos

Una sola migración generada con `npm run db:generate`, sin SQL a mano y sin tocar datos existentes.

| Tabla | Cambio | Por qué |
|---|---|---|
| `journal_entry` | El enum `journal_entry_kind` suma `log` (lo anotado). `from_status_id` y `to_status_id` pasan a aceptar vacío. Suma `note text`, `duration_minutes integer` y `played_minutes integer`. Índice por `(library_game_id, occurred_on)`. | Una entrada anotada es una sola cosa con tiempo opcional: si fuera `session` y `note`, editar el tiempo cambiaría el tipo y podrían quedar inconsistentes. Es sesión si tiene `duration_minutes`; lo decide el modelo (§4). `played_minutes` son las horas al abandonar (§7). |
| `journal_entry_reason` (nueva) | `id`, `user_id`, `journal_entry_id` (cascada), `reason_id`, `created_at`, `updated_at`; única `(journal_entry_id, reason_id)` | Los motivos elegidos al abandonar. |
| `reason` (nueva) | `id`, `user_id`, `name`, `position`, `system_key`, `removed_at` (vacío si está vigente), `created_at`, `updated_at`; única `(user_id, system_key)` | Los motivos. Quitar uno le pone `removed_at`: deja de ofrecerse y el diario lo sigue nombrando. `system_key` cumple la misma función que en los estados: un motivo de fábrica sin renombrar se ve en el idioma elegido. |
| `status` | Suma `active boolean not null default true` y `removed_at` (vacío si está vigente). | Desactivar (§6). Borrar un estado propio le pone `removed_at` en lugar de borrar la fila: los cambios de estado viejos del diario apuntan a él y lo siguen nombrando. |
| `library_game` | Suma `review text` y `tags text[]` (vacío es «sin etiquetas»). | La reseña y las etiquetas son del juego (§9, §10). |
| `user_settings` | Suma `show_score_label boolean not null default false`. | El interruptor del puntaje vale en todos los dispositivos (§11). Sin fila, vale apagado. |

- **Etiquetas en una columna `text[]`, no en las tablas `tag` y `game_tag` que preveía `decisiones.md` §4.** Las etiquetas se filtran y se sugieren en el navegador, sobre la biblioteca que ya está cargada; una lista en el juego viaja sola en `LibraryGame`, sin otra consulta ni uniones, y una etiqueta que ya no usa nadie deja de existir sola (escenario «Última etiqueta»). Lo que se pierde es renombrar una etiqueta en todos los juegos de una vez, que no está en las specs. Mismo criterio que `catalog_game.alternative_names` en `06`.
- **`tags` puede quedar vacía (`null`) y no `'{}'`:** un default de arreglo vacío pide escribir SQL en el default; `null` y `[]` significan lo mismo y el mapper los iguala.
- **La columna `color` de `status` se queda** y la llena el modelo al crear (§6). Ya no se cambia.
- La regla «una entrada anotada tiene tiempo o texto» la aplica el modelo, no un `check` de la base: escribirlo pediría SQL crudo (`CLAUDE.md` §VI).

**Cómo viaja a `LibraryGame`.** Suma campos opcionales que se omiten cuando valen lo de siempre, como `hundredPercent` en `04`: así los tests de repositorio que comparan un `LibraryGame` entero siguen pasando.

- `sessionMinutes?`: la suma de las sesiones del diario, solo si hay alguna. `listLibrary` la trae con una consulta agrupada por juego (`sum` de Drizzle, sin SQL crudo), filtrada por usuario.
- `tags?`: solo si tiene alguna.
- `review?`: solo si tiene reseña.
- `abandonment?`: solo si el juego está en «Abandonado», su último cambio de estado es el que lo llevó ahí y ese cambio tiene al menos un motivo: `{ reasons }`, con los nombres ya resueltos (también los quitados). La nota y las horas quedan en el diario (§8). Se mira el último cambio del juego, sea cual sea, y no el último a «Abandonado»: si se borra el abandono actual (§4), un abandono más viejo no vuelve a mostrar su «i». `listLibrary` lo arma con una consulta de los cambios de estado de los juegos en «Abandonado» y sus motivos.

### 4. Diario

- **Modelo** (`model/journal/journal-entry.ts`): `JournalEntry` es una unión de `LogEntry` (fecha, tiempo opcional, texto opcional) y `StatusChangeEntry` (fecha, estado nuevo, motivos, horas y nota). `validateLogEntry(input, today)` exige tiempo o texto (`EmptyJournalEntryError`: «Anotá cuánto jugaste o escribí algo»), rechaza una fecha futura (`JournalDateInFutureError`) y normaliza: un tiempo de 0 h 0 min es «sin tiempo», y el texto vacío es «sin texto». `sortJournal` ordena por fecha, de la más nueva a la más vieja, y en el mismo día por el momento de carga (`createdAt`, y el id para desempatar). `journalSummary` cuenta las sesiones (las anotadas con tiempo) y suma sus minutos. Editar una entrada no la mueve dentro de su día: conserva su `createdAt`.
- **Tiempo:** dos campos, «h» y «min», enteros; minutos de 0 a 59 y horas hasta las 9999. Se guarda en minutos, como `copy.playtime_minutes`. `durationParts(minutes)` en el modelo da horas y minutos; el texto («2 h 10 min», «45 min», «18 h», «3 h 05 min») sale del catálogo, con los minutos en dos cifras cuando hay horas, como el diseño.
- **Texto:** hasta 2000 caracteres.
- **Persistencia:** `persistence/repository/journal/journal-repository.ts` con `listForGame`, `addLog`, `updateLog`, `removeEntry` y `annotateAbandon`. `listForGame` trae los nombres del estado nuevo y de los motivos con sus `system_key`, también de estados y motivos borrados o quitados. `updateLog` solo toca entradas `log` del usuario: un cambio de estado no se edita.
- **Borrar un cambio de estado.** `removeEntry` borra cualquier entrada del usuario, anotada o cambio de estado. Los motivos se van con ella por la cascada de `journal_entry_reason`, y la nota y las horas son columnas de la misma fila. No toca `library_game`: el estado actual y su «desde el…» (`status_since`) son del juego, no del diario, así que borrar «Pasó a Quiero jugarlo» deja a Petit Planet en Backlog desde la misma fecha. Si era el abandono actual, la tarjeta deja de mostrar el «i» porque `abandonment` mira el último cambio del juego (§3), y «¿Por qué lo dejás?» ya no tiene sobre qué anotar (`abandonTarget`).
- **Servicio:** `service/journal/journal-service.ts`, aparte de `library-service.ts` para no agrandar sus dependencias (así no cambian sus falsos de `tests/service/game/fakes.ts`). Confirma que el juego sea del usuario y delega en el modelo.
- **Nota al agregar:** `NewLibraryEntry` suma `note?`. `addIgdbGame` y `addManualGame` la insertan como entrada `log` con la fecha de hoy en la misma transacción del alta. Si el juego ya estaba en la biblioteca, el alta no ocurre y la nota no se guarda.
- **Pantalla:** `components/journal/` con `JournalList` (entradas y encabezado), `JournalEntryDialog` (anotar y editar, con la fecha de hoy por defecto) y `journal-text.ts` (la línea de cada cambio de estado: «Pasó a Abandonado · Me aburrió · con 14 h jugadas»). El hook `use-journal-entry-form.ts` maneja el formulario. Borrar pide confirmación con el `ConfirmDialog` de siempre. En un cambio de estado, la confirmación nombra la línea («Se borra «Pasó a Abandonado» del 3 mar…») y avisa si se van con ella los motivos, la nota o los dos; sin nada anotado, no los menciona. Avisa también que el juego sigue en el estado que tiene ahora.

### 5. Horas jugadas

`playedHours` y `hasPlayedHours` (`model/game/library-game.ts`) pasan a la regla de la spec:

1. El total a mano, si existe.
2. Si no, la suma de las copias, **si alguna copia informa más de 0 h**.
3. Si no, la suma de las sesiones (`sessionMinutes`), si hay alguna.
4. Si tampoco hay sesiones, la suma de las copias, como hoy (0, o sin horas si ninguna copia las informa).

Una copia con 0 h no tapa las sesiones: un juego comprado en Steam y jugado en otra plataforma (Celeste, 0 h en Steam y 3 h de sesiones) muestra las sesiones. `hasPlayedHours` suma «o tiene sesiones» a lo de hoy. Sin sesiones, el paso 4 da exactamente lo de hoy, y ningún test existente tiene sesiones (el campo no existe todavía): los tests de `tests/model/game/played-hours.test.ts`, `filters.test.ts`, `sort-and-summary.test.ts` y `GameCard.test.tsx` no cambian. La tarjeta, la ficha («Jugaste»), el filtro y el orden por horas usan esta misma función, así que el cambio llega a todos a la vez.

### 6. Estados propios

- **Modelo** (`model/status/status.ts` y un archivo nuevo `model/status/status-edit.ts`):
  - `statusColorFor(group, systemKey)`: el color de su grupo, salvo «Quiero jugarlo» (ámbar), «Backlog» (gris) y «Lo probé» (violeta), como hoy en `DEFAULT_STATUSES`. Un estado nuevo lo toma de acá.
  - `planNewStatus(statuses, group, name)`: va al final del grupo, sin `system_key` (eso lo marca «TUYO»).
  - `validateStatusName(statuses, name, ownId?)`: entre 1 y 30 caracteres después del trim, y sin repetir el nombre de otro estado vigente sin distinguir mayúsculas ni acentos (`normalizeText`). Errores `StatusNameRequiredError`, `StatusNameTooLongError` y `StatusNameTakenError`.
  - `moveStatus(statuses, id, direction)`: intercambia con el vecino del mismo grupo y devuelve las posiciones nuevas; en los bordes no cambia nada.
  - `planStatusRemoval(status, games, target, today)`: un estado de fábrica no se borra (`DefaultStatusRemovalError`). Sin juegos no hay nada que pasar. Con juegos pide un destino (`StatusInUseError` si falta) que no sea el mismo estado ni uno desactivado (`StatusRemovalTargetError`), y devuelve el pase de cada juego con `planGameStatusChange`: su «Pasó a X» en el diario, las horas si el destino es «Abandonado» (§7) y las marcas.
  - `restoredName(statuses, status)`: el nombre de fábrica de un estado de fábrica (el de `DEFAULT_STATUSES`, que es la marca de «no lo renombró», así que vuelve a verse en el idioma elegido). Un estado propio no tiene (`OwnStatusRestoreError`), y si otro estado vigente ya usa ese nombre, `StatusNameTakenError`, como al renombrar.
  - `selectableStatuses(groups, currentId)`: lo que ofrecen el diálogo de estado y agregar: los activos, más el actual del juego si está desactivado. `filterableStatuses(groups, games)`: los filtros de la biblioteca muestran los activos y los desactivados que tienen algún juego.
- **Reordenar con «Subir» y «Bajar» y no arrastrando** como el diseño: dos botones de 44 px funcionan igual con teclado, lector de pantalla, mouse y dedo, y no piden una librería de arrastre. Cada movimiento se guarda enseguida.
- **Renombrar** se guarda al salir del campo o con Enter; vacío o igual que antes no cambia nada. Cada acción avisa con el `Toast` de siempre («Estado renombrado», «Rejugando quedó desactivado»).
- **Borrar** marca `removed_at`: el estado desaparece de Ajustes, de los selectores y de los filtros, y el diario sigue diciendo «Pasó a Rejugando».
- **Borrar un estado con juegos** (`components/status/RemoveStatusDialog.tsx`). La página trae cuántos juegos tiene cada estado (`countGamesByStatus`, una consulta agrupada). Sin juegos, la ventana es la confirmación de siempre. Con juegos es la misma ventana chica: explica «Rejugando» tiene 2 juegos. Para borrarlo, primero elegí a qué estado los pasás. («tiene 1 juego» y «lo pasás» con uno solo) y ofrece un selector «Pasarlos a» («Pasarlo a» con uno), cerrado y sin nada elegido («Elegí un estado»), con los estados activos agrupados y sin el que se borra. Es un `<select>` nativo con `optgroup`, como el estado al agregar (`StatusSelect`): se elige uno solo y no agranda la ventana. Una lista de botones, como la del diálogo de estado, la hacía demasiado grande y aparecía sin explicar por qué. «Pasar y borrar» se habilita recién al elegir. `markRemoved(userId, statusId, moves)` hace todo en una transacción: escribe cada pase con `writeGameStatusChange` (el mismo de cambiar el estado de un juego), revisa que el estado ya no tenga juegos y recién ahí le pone `removed_at`. Si mientras tanto entró un juego al estado, no se borra nada y vuelve `StatusInUseError`. Al pasar a «Abandonado» no hay formulario de motivos; las horas quedan igual que en cualquier abandono.
- **«Jugado» y «Completado» como destino** cambian la marca «Sin fin» como si se aceptara el aviso (`04` design.md §22): son varios juegos a la vez y no hay un aviso por juego. Es lo que significa pasar a esos estados.
- **Restaurar nombre:** el botón va en el lugar de la «×» de los propios, solo en los de fábrica renombrados (`hasDefaultName` falso), con el nombre accesible «Restaurar nombre de Lo dejé». Avisa con el `Toast` («Nombre restaurado»).
- **Desactivado:** no se ofrece al cambiar de estado, al agregar ni en la importación (`activeStatusesOf` filtra por `active`). Los destinos automáticos siguen funcionando aunque estén desactivados: un juego nuevo sin estado elegido entra en Backlog y la sincronización de Steam suma en Jugando o Backlog. Desactivar es «no me lo ofrezcas», no «no existe», y esos flujos necesitan un destino fijo.
- **Función conservada:** todo lo que depende de un estado de fábrica ya lo busca por `system_key` (`findStatusByKey`), así que renombrar no rompe nada. El aviso de gratis de Epic de `09` tendrá que buscar «Quiero jugarlo» de la misma forma.
- **Servicio:** `service/status/status-settings-service.ts`, aparte de `status-service.ts` por el mismo motivo que el diario: no cambian las dependencias que ya usan sus tests. `statusRepo` suma `rename`, `savePositions`, `setActive`, `insert`, `markRemoved` y `countGamesByStatus`. `listByUser` deja afuera los borrados. Para planear el pase de los juegos, el servicio recibe también `gameRepo.listLibrary` y `clock`.

### 7. Formulario al abandonar

- **Dos pasos en la misma ventana.** Primero se guarda el estado con «Guardar como «Abandonado»», como cualquier otro. Si el estado nuevo es el de `system_key` `abandoned`, la ventana no se cierra: cambia a «¿Por qué lo dejás?», con los motivos (botones con `aria-pressed`, varios a la vez), la nota y los botones «Saltear» y «Guardar». «Guardar» se habilita con un motivo o una nota, así no hace lo mismo que «Saltear». Cerrar la ventana es saltear. Así el cambio ya está guardado cuando se pregunta (escenario «Saltear») y los dos botones nunca hacen lo mismo (`CLAUDE.md`, Frontend). El diseño ponía el formulario al costado, antes de guardar.
- **Las horas se guardan solas al cambiar de estado:** `planGameStatusChange` suma `playedMinutes` a la entrada cuando el destino es «Abandonado» y el juego tiene horas (§5). Por eso también quedan con «Saltear»: el diario muestra «Pasó a Abandonado · con 14 h jugadas».
- **«Guardar» llama a `noteAbandonAction(gameId, reasonIds, note)`.** El servicio busca el último cambio de estado del juego; el modelo (`abandonTarget`) exige que el juego siga en «Abandonado» y que ese cambio sea el que lo llevó ahí (`NotAbandonedError` si no). El repositorio guarda la nota y los motivos en una transacción. Los motivos tienen que ser del usuario y estar vigentes.
- **Motivos:** `model/status/reason.ts` con los de fábrica (`bored`, `too_hard`, `technical`, `no_time`, `later`, `no_people`, en ese orden), `validateReasonName` (1 a 30 caracteres, sin repetir uno vigente) y `hasDefaultReasonName`. Se crean al primer uso, como los estados. `persistence/repository/status/reason-repository.ts` y `service/status/reason-service.ts`. Quitar marca `removed_at`.

### 8. Motivo en la biblioteca

- **El ícono «i» va fuera del link de la tarjeta**, como hermano dentro del `article`: no se anidan elementos interactivos. La tarjeta en modo selección hace lo mismo.
- **Chico a la vista, 44 px para el dedo.** El ícono visible tiene el tamaño de las demás marcas de la fila de copias; el `button` que lo envuelve mide 44 × 44 px, centrado sobre el ícono, y lo que sobra es transparente y no empuja nada.
- **Su lugar en la fila está reservado.** Cuando el juego tiene `abandonment`, la fila de las etiquetas de copias deja al final un espacio del ancho del ícono, y el botón se posiciona sobre ese espacio. Así el ícono nunca tapa una etiqueta de copia y la fila no suma alto; si las copias no entran, bajan de renglón antes del espacio, como hoy.
- **Es el popover nativo, como `HelpTip`:** se abre al tocarlo y, con mouse, al pasar por encima (`showPopover` y `hidePopover` en los eventos de puntero). Muestra solo los motivos, «Me aburrió · Problemas técnicos»; sin motivos no hay ícono, y la nota y las horas quedan en el diario. Sin Radix: `CLAUDE.md` pide consultar antes otra primitiva y el popover nativo ya resuelve foco, Escape y tocar afuera.
- **Pegada al ícono, ubicada con JavaScript.** Con anclas de CSS, la ventanita abierta al pasar el mouse (`showPopover`, sin el botón como origen) no tenía ancla y quedaba arriba a la izquierda de la pantalla. Al abrirse, `placePopover` (una función pura en `components/ui/popover-position.ts`) la pone debajo del ícono si entra, si no arriba, centrada sobre él y corrida lo necesario para quedar dentro de la pantalla, con un margen. Mientras está abierta se vuelve a ubicar al desplazar la página o cambiar el tamaño de la ventana. Hasta ubicarla no se ve, así no aparece un instante en otro lado.
- Componente `components/game/AbandonNote.tsx`; los nombres de los motivos salen de `reason-text.ts`, como en el diario.

### 9. Reseña

- `review` en `library_game`; `model/game/review.ts` con `normalizeReview` (trim; vacía es «sin reseña»; hasta 10 000 caracteres, `ReviewTooLongError`).
- En la ficha, «Tu reseña» con el `textarea` del diseño y «Guardar reseña», habilitado solo si el texto cambió. El aviso dice «Reseña guardada» o, si quedó vacía, «Reseña borrada».
- El servicio va en `service/game/review-service.ts` (como `price-seen-service.ts` en `06`).

### 10. Etiquetas

- **Modelo** (`model/game/tags.ts`): `normalizeTag` (trim y espacios repetidos a uno; de 1 a 40 caracteres), `addTag(gameTags, usedTags, name)`: si el usuario ya usa una igual sin distinguir mayúsculas ni acentos, toma esa escritura («narrativo» queda «Narrativo»); si el juego ya la tiene, no cambia nada. Hasta 20 por juego (`TooManyTagsError`). `removeTag`. `usedTags(games)` y `suggestTags(usedTags, gameTags, text)`: primero las que empiezan igual y después las que contienen el texto, sin las que el juego ya tiene, hasta 5.
- **Sugerencias en la ficha:** la página pide al servicio las etiquetas usadas (`listUsedTags`, que lee la columna `tags` de los juegos del usuario y las junta en el modelo). Se muestran como botones de 44 px debajo del campo, no con `<datalist>`, que no se puede estilar ni probar.
- **Filtro:** `LibraryFilters` suma `tags`, que se combina con los demás y vale «cualquiera de ellas», como las tiendas. Se ofrecen las etiquetas de los juegos que se ven según «Ocultos», como el filtro de tiendas (`decisiones.md` §5), con su cantidad. En la URL va como `etiqueta`, repetido una vez por etiqueta (`getAll`): una etiqueta puede tener comas, y los demás filtros ya usan la coma para separar.
- El servicio va en `service/game/tag-service.ts`.

### 11. Etiquetas del puntaje

- **Modelo:** `scoreRange(score)` devuelve la clave del rango (`horrible`, `veryBad`, …, `masterpiece`), con los mismos bordes que hoy. Los nombres salen del catálogo (`score.labels.<clave>`). `scoreLabel`, que hoy devuelve el texto en español, se reemplaza por `scoreRange` (§13).
- `UserSettings` suma `showScoreLabel`; sin fila vale `false`. `settings-service.ts` suma `getPreferences` y `setShowScoreLabel`, y el repositorio, `saveShowScoreLabel` (inserta o actualiza, como `saveLocale`).
- La biblioteca y la ficha reciben `showScoreLabel` de su página y se lo pasan a `GameCard` y `ScoreControl`. Cada lugar conserva el formato del puntaje que ya muestra y le agrega « · Excelente» con el texto del catálogo, que arma el hook `use-score-text.ts`: la tarjeta, «9.8/10 · Excelente»; la ficha, el número en su campo («9.8») y « · Excelente» en el lugar que `ScoreInput` ya reserva al lado (hoy vacío cuando hay puntaje), también en el texto para lectores de pantalla. Al tocar el interruptor se refresca el layout de `(app)`, así que al volver a la biblioteca ya se ve, sin recargar.

### 12. Validación y errores

- **Zod en las acciones:** ids uuid; fecha `AAAA-MM-DD`; horas enteras de 0 a 9999 y minutos de 0 a 59, opcionales; textos con trim y tope (nota 2000, reseña 10 000, etiqueta 40, nombre de estado o motivo 30); `reasonIds` de 0 a 20 uuid; `direction` `up` o `down`; `active` y `on` booleanos.
- **Existencia y dueño:** en los servicios, por el repositorio (`GameNotFoundError`, `StatusNotFoundError`, `JournalEntryNotFoundError`, `ReasonNotFoundError`).
- **Invariantes:** en el modelo, con los errores con nombre de §4, §6, §7, §9 y §10, cada uno con su texto en `errors` de los dos catálogos.

### 13. Tests existentes que cambian

- **`tests/model/game/score.test.ts`, bloque `scoreLabel`:** fija textos en español que devuelve el modelo, y la interfaz necesita el texto del catálogo en los dos idiomas. Esos mismos casos (los bordes de cada rango, 0.0 y 10.0) pasan a `scoreRange` con las claves, y los textos se comprueban en el test de los catálogos y en el componente. Lucas ya dio el «sí» para este bloque.
- **`tests/i18n/plurals.test.tsx` (de `03`):** `library.summary` suma el nombre actual de «Quiero jugarlo» como variable (§17), y el test llama al texto sin ella. Sus cuatro casos suman el nombre, con los mismos resultados. Lucas dio el «sí».
- **Tests de esta etapa que cubren lo que cambió después de probar la app** (con el «sí» de Lucas): que un cambio de estado no se borra (`JournalList`, el repositorio y el servicio del diario), «Estado en uso» (modelo, servicio, repositorio, componente y e2e), «Tarjeta con motivo» y lo que trae `abandonment` (repositorio, componente y e2e).
- Ningún otro test existente debería cambiar. Los cambios de firma son opcionales a propósito (`NewLibraryEntry.note?`, los campos nuevos de `LibraryGame`, `playedMinutes?` en la entrada del cambio de estado) y los servicios nuevos van aparte para no tocar los falsos. Si igual se rompe alguno (por ejemplo `game-screen.test.tsx`, `StatusDialog.test.tsx` o `library-screen.test.tsx` al sumar secciones o el paso del abandono, o un `vi.mock` de un módulo de acciones), se frena y se pregunta.

### 14. Carpetas y archivos nuevos

Se proponen carpetas nuevas, que se crean al aprobar este diseño. Son el contexto `journal`, que ya existe en `model/` y `persistence/sql/`, en las capas donde ahora tiene archivos, más la pantalla de Ajustes:

- `persistence/mapper/journal/`, `persistence/repository/journal/`, `service/journal/`, `components/journal/`, `app/(app)/settings/statuses/`, y sus espejos en `tests/`.

Archivos nuevos en carpetas que ya existen:

| Capa | Archivos |
|---|---|
| `model/status/` | `status-edit.ts` (§6), `reason.ts` (§7) |
| `model/game/` | `review.ts` (§9), `tags.ts` (§10) |
| `persistence/sql/status/` | `reason.ts` |
| `persistence/sql/journal/` | `journal-entry-reason.ts` |
| `persistence/mapper/status/` | `reason-mapper.ts` |
| `persistence/repository/status/` | `reason-repository.ts` |
| `service/status/` | `status-settings-service.ts`, `reason-service.ts` |
| `service/game/` | `review-service.ts`, `tag-service.ts` |
| `app/(app)/games/[id]/` | `journal-section.tsx`, `review-section.tsx`, `tags-section.tsx` |
| `components/status/` | `AbandonForm.tsx`, `StatusSettings.tsx` (los grupos editables), `ReasonSettings.tsx`, `RemoveStatusDialog.tsx` (§6), `StatusOptions.tsx` (la lista del diálogo de estado), `status-names.tsx` (§17) |
| `components/ui/` | `popover-position.ts` (§8) |
| `components/game/` | `AbandonNote.tsx`, `ReviewEditor.tsx`, `TagEditor.tsx` |
| `components/library/` | `TagFilter.tsx` (si `OptionFilter` no alcanza tal cual) |
| `hooks/` | `use-journal-entry-form.ts`, `use-tag-editor.ts`, `use-score-text.ts` |
| `tests/e2e/` | `journal.spec.ts`, `statuses.spec.ts`, `review-and-tags.spec.ts`, `score-labels.spec.ts` |

### 15. Idiomas

Todos los textos nuevos entran en `es.json` y `en.json` en la misma tarea que los usa: el diario en `journal`, Ajustes en `settings.statuses`, el formulario en `status.abandon`, los motivos de fábrica en `reasons.defaults`, la reseña y las etiquetas en `game.review` y `game.tags`, el filtro en `filters.tags`, los rangos en `score.labels` y los errores en `errors`. Los nombres que escribe el usuario (estados, motivos, etiquetas, notas, reseña) no se traducen; los de fábrica sin renombrar se muestran en el idioma elegido (`03` design.md §8).

### 16. Tests

- **Modelo:** diario (validación, orden, resumen, tiempo), horas jugadas, edición de estados, motivos, abandono, reseña, etiquetas y rangos del puntaje, sin base ni framework. Cada escenario de las cinco specs que se decide en el modelo tiene ahí un test con su nombre.
- **Repositorio (PGlite):** la migración (filas existentes intactas: los cambios de estado viejos siguen leyéndose), el diario con sus motivos, la suma de sesiones y el abandono en `listLibrary`, estados (renombrar, posiciones, activar, borrar con `removed_at`), motivos, reseña, etiquetas y el ajuste del puntaje; y en cada repositorio «el usuario A no ve ni cambia nada del B».
- **Servicio:** con falsos por parámetro, para los servicios nuevos.
- **Componentes y hooks:** `JournalList`, `JournalEntryDialog`, `StatusDialog` con el paso del abandono, `AbandonForm`, `AbandonNote`, `StatusSettings`, `ReasonSettings`, `ReviewEditor`, `TagEditor`, el filtro de etiquetas y la tarjeta con la etiqueta del puntaje.
- **E2e** a 390 y 1440 px, y una versión `@i18n` en inglés de cada archivo nuevo: `journal.spec.ts`, `statuses.spec.ts`, `review-and-tags.spec.ts` y `score-labels.spec.ts`. `add.spec.ts`, `library.spec.ts`, `played-hours.spec.ts`, `settings.spec.ts` e `import.spec.ts` tienen que seguir pasando sin cambios.

### 17. El nombre actual en los textos

Un estado de fábrica renombrado conserva su función, y todo texto que lo nombra dice su nombre actual (spec «Nombre nuevo en todos lados»).

- **`StatusNamesProvider` y `useStatusNames`** (`components/status/status-names.tsx`): las páginas que ya cargan los estados (la biblioteca, la ficha, agregar, importar y Ajustes › Estados y motivos) los pasan al proveedor, y cualquier componente pide el nombre actual de cada `system_key`, con `statusName` (un estado de fábrica sin renombrar, en el idioma elegido). Sin proveedor, o si el estado no está, vale el nombre de fábrica del idioma: así los componentes que se usan solos siguen diciendo lo mismo que hoy. Un contexto y no una prop por componente porque la ayuda (`HelpTip`) está a varios niveles de cada página.
- **Textos que pasan a llevar el nombre como variable:** `settings.statuses.hints.dropped` («Lo dejé pide motivo»), `settings.reasons.description`, `help.endless.text` («queda «Jugado»»), `library.summary` («en «Quiero jugarlo»»), `add.result.wishlist`, `import.groups.play.hint` y `.explanation`, `import.groups.status.explanation` e `import.choices.howLeft.backlog` (los tres de la importación nombran el Backlog del usuario, donde entran esos juegos). `errors.NOT_ABANDONED` deja de nombrar el estado: el error sale del servidor, que no sabe el idioma de los nombres de fábrica, y alcanza con «Este juego cambió de estado mientras tanto».
- **Lo que no cambia:** `import.review.ignAs.*` e `import.review.ignStatus.*` describen los estados de IGN, no los del usuario; «Cuenta como «jugando»» y «Cuenta como completado» describen el grupo. Los textos que ya reciben el estado (`status.dialog.saveAs`, `check.notes.inLibrary`, `import.review.enters`, el diario) ya usan `statusName`.

## Risks / Trade-offs

- [Pasar varios juegos a «Jugado» o «Completado» al borrar un estado cambia su marca «Sin fin» sin un aviso por juego] → Es lo que significan esos estados (§6); la marca se puede cambiar después desde «Editar».
- [Un juego entra al estado entre que la ventana cuenta sus juegos y se confirma] → La transacción revisa que no quede ninguno antes de borrar; si queda, no se borra nada y la pantalla lo dice.

- [Sumar un valor al enum `journal_entry_kind` dentro de la transacción de las migraciones] → Postgres lo permite desde la versión 12 mientras la misma transacción no use el valor nuevo, y la migración no lo usa. Se prueba contra PGlite con las migraciones reales.
- [Las etiquetas en `text[]` no permiten renombrar una en todos los juegos de una vez] → No está en las specs. Si hiciera falta, se recorren los juegos del usuario en el modelo; con miles de juegos sigue siendo una sola transacción.
- [Dos pasos al abandonar: el estado se guarda aunque después falle el formulario] → Es lo que pide «Saltear»: el formulario es opcional. Si «Guardar» falla, el error se ve en la ventana y se puede reintentar.
- [`noteAbandonAction` después de que el juego cambió de estado en otra pestaña] → El modelo lo rechaza (`NotAbandonedError`) en lugar de anotar un cambio viejo.
- [El popover del «i» se abre al pasar el mouse por encima mientras se recorre la grilla] → Se cierra al salir; en el celu solo se abre al tocar.
- [Un estado desactivado sigue recibiendo juegos de la sincronización de Steam o del alta sin estado elegido] → Es a propósito (§6); el juego se ve en ese estado y se puede cambiar. Se suma a `decisiones.md`.
- [La consulta de `abandonment` en `listLibrary`] → Solo los juegos en «Abandonado», y de cada uno su último cambio; son decenas de filas.
- [`decisiones.md` y las specs dicen cosas distintas hasta la tarea de cierre] → Las specs mandan; la tarea 9.1 lo deja al día.

## Migration Plan

1. La migración (columnas nuevas en `journal_entry`, `status`, `library_game` y `user_settings`, el valor nuevo del enum y las tablas `reason` y `journal_entry_reason`) se aplica con el deploy, como las anteriores. No borra ni cambia nada existente: los cambios de estado guardados desde `02` siguen igual y se ven en el diario.
2. Los motivos de fábrica se crean solos al primer uso.
3. **Vuelta atrás:** volver al deploy anterior. Las columnas y tablas nuevas no molestan al código viejo, que no las lee y solo escribe cambios de estado con sus dos estados, como siempre. Lo anotado mientras tanto queda guardado y vuelve a verse al deployar de nuevo. No hace falta deshacer la migración.
4. No hace falta configurar nada fuera del repo.
