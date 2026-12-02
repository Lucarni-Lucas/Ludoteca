# Design

## Context

La motivación está en `proposal.md` (Why) y los comportamientos en `specs/lo-tengo`, `specs/duplicados`, `specs/donde-comprarlo` y `specs/catalogo`. Lo que condiciona el cómo:

- **La biblioteca entera ya viaja al navegador** (`decisiones.md` §2). `/library` carga `listLibrary` en el servidor y filtra en memoria con las funciones de `model/game/filters.ts`. `LibraryGame` y `Copy` son datos planos, con el tipo, la tienda, la fecha y la marca «Ya no lo tengo» de cada copia.
- **La regla de propiedad ya existe a medias:** `isOwnCopyKind` (Comprado, Gratis, Físico, Otro) e `isLost` en `model/copy/copy.ts`. `normalizeText` (sin mayúsculas ni acentos) en `model/game/normalize-text.ts`.
- **`/check` ya existe** como «Próximamente» y está en la navegación de PC y celu. El buscador del encabezado de PC ya lleva a `/check?q=<texto>` (e2e «buscar en el encabezado lleva a ¿Lo tengo? con el texto»).
- **Agregar un juego que ya está** en la biblioteca no pasa por el alta: el resultado de IGDB dice «En tu biblioteca» y lleva a la ficha con `?copy=new`. Toda copia que agrega el usuario entra por `addCopy` del servicio de copias.
- **El catálogo no guarda nombres alternativos.** `catalog_game` tiene título, año, desarrollador, portada, link y duración. `getGame` y `getGamesData` del adapter de IGDB piden esos campos; `search` pide nombre, fecha, portada y `version_parent`.
- **La búsqueda de «Agregar juego»** usa `name ~ "…"*` hasta 3 letras y `search` desde 4 (`igdb-adapter.ts`). `search` de IGDB busca palabras enteras: «holl» no encuentra Hollow Knight. El adapter ya usa el endpoint `multiquery` para los nombres exactos de la importación, y el IGDB falso de los e2e ya responde `multiquery`, `search` y `name ~ "…"*`.
- **No hay tabla de precios ni columna de duplicados.** `decisiones.md` §4 previó `price_seen` e `intentional_duplicate`; las specs nuevas reemplazan la copia intencional por una opción del juego.
- **Las fechas no usan `Intl` al dibujarse** (`i18n/dates.ts`): en es-AR da distinto en Node y en los navegadores y rompe la hidratación.
- **El aviso «Antes de agregar algo que ya tenés»** pasó a `09` (`specs/avisos`), apagado por defecto. Esta etapa no lo construye.

## Goals / Non-Goals

**Goals:**

- El veredicto de «¿Lo tengo?», la búsqueda y la regla de duplicado como funciones puras de `model/`, que corren en el navegador sobre la biblioteca que ya está cargada: sin pedidos al servidor mientras se escribe, y listas para la lectura sin conexión de `08`.
- Ningún dato calculado guardado: el veredicto y el duplicado se calculan (`decisiones.md` §4).
- Que los juegos que ya están en la biblioteca reciban sus nombres alternativos sin que el usuario haga nada.
- Una sola búsqueda en IGDB por cada texto de «Agregar juego».

**Non-Goals:**

- El aviso antes de agregar algo que ya tenés y su interruptor (`09`).
- Buscar en IGDB desde «¿Lo tengo?» los juegos que no están en la biblioteca: se ofrece agregarlos, que sí busca en IGDB.
- La sección «Dónde buscamos» del diseño (salió de la spec).
- Seguimiento automático de precios (`decisiones.md` §8) y convertir monedas.

## Decisions

### 1. Pantallas y diferencias con el diseño

| Pantalla | Referencia | Diferencias |
|---|---|---|
| ¿Lo tengo? (PC) | `design/Escritorio-LoTengo.dc.html` | Sin la sección «Dónde buscamos» (salió de la spec). La columna del costado queda solo con «Búsquedas recientes». Sin resultados, el primer botón dice «Agregar a tu biblioteca» (la spec; el diseño decía «Agregar a «Quiero jugarlo»») y entra en Backlog. Un juego propio con dos copias no lleva la nota «Lo tenés dos veces…» del diseño: el duplicado se avisa en la biblioteca. En «Dónde comprarlo», la línea dice «Visto el 5 nov» y, solo si el precio tiene más de 30 días, «Precio de hace 2 meses, puede haber cambiado» (el diseño decía siempre «lo cargaste vos, puede haber cambiado»). «Editar precio» es un link «Editar» a la ficha, donde se edita y se borra (§11). La portada es la de `GameCover`, con iniciales si no hay imagen. El título del resultado es un link a la ficha. |
| ¿Lo tengo? (celu) | `design/Movil-LoTengo.dc.html` | Las mismas. «Búsquedas recientes» aparece con el buscador vacío, como en el diseño. |
| Biblioteca, aviso de duplicados | `design/Main.dc.html` (aviso arriba de la grilla) | Un solo aviso plegado que resume («3 juegos están dos veces en tu biblioteca»), con el botón para desplegarlo; el diseño tenía un aviso por juego. Al desplegar, cada juego con sus copias en líneas como en «¿Lo tengo?» («Epic Games · Gratis · may 2020»), «Ver el juego» y «No avisar más»; abajo, «No avisar por ninguno». El texto del diseño «Desde ahora te avisamos antes de que pase de nuevo» no va: ese aviso es de `09` y está apagado por defecto. Sin la marca «2 COPIAS» en la portada. |
| Biblioteca, tarjeta | `design/Main.dc.html` (bloque «Dónde comprarlo») | La tarjeta entera ya es un link a la ficha (`GameCard`), así que el bloque es texto adentro de ese link y no un link aparte (no se anidan links). Dice «Dónde comprarlo: Steam · ARS 1000», como la spec; la fecha y el aviso de precio viejo quedan para «¿Lo tengo?» y la ficha. |
| Ficha del juego | No está en el diseño | Sección «Dónde comprarlo» con lo anotado, «Anotar dónde comprarlo», «Ir a la tienda», «Editar» y «Borrar», con el estilo de la lista de copias. El interruptor «Avisar si está repetido» (el `Toggle` de `02`) debajo de las copias. |
| Agregar juego | `design/Escritorio-Agregar.dc.html`, `design/Movil-Agregar.dc.html` | Sin cambios visuales. Acepta `?q=` (el buscador arranca con ese texto) y `?copy=new` (el diálogo de agregar arranca con una copia para completar), y los pasa a «Cargar a mano». |

### 2. Rutas y acciones

| Ruta | Cambio |
|---|---|
| `/check` | Deja de ser «Próximamente». Carga la biblioteca con `listLibrary` y la pasa a `CheckScreen`, que busca en memoria. Lee `?q=` como texto inicial (el buscador del encabezado ya lo manda). Después de responder, pide los nombres alternativos que falten (§7) con `after()` de `next/server`. `maxDuration = 20`, como las demás con base. |
| `/add`, `/add/manual` | Leen `q`, `title` y `copy` de la URL (§9). |

**Server Actions:**

- `app/(app)/games/[id]/actions.ts`: `addPriceSeenAction`, `updatePriceSeenAction`, `removePriceSeenAction` y `setDuplicateWarningAction(gameId, on)`. Refrescan la ficha y la biblioteca, como las demás de la ficha.
- `app/(app)/library/actions.ts`: `stopDuplicateWarningAction(gameIds)`. «No avisar más» manda un id; «No avisar por ninguno», todos los del aviso. Es una sola acción porque es la misma operación sobre uno o varios juegos, como `setHiddenAction`.
- `/check` no tiene acciones: solo lee.

### 3. Carpetas y archivos nuevos

Se propone una carpeta nueva, que se crea al aprobar este diseño:

- `components/check/`: `CheckResult` (un resultado con su veredicto, notas, copias y «Dónde comprarlo»), `CheckNoMatch` y `RecentSearches`, con `check-text.ts` para los textos del veredicto. «¿Lo tengo?» no es un contexto del dominio, pero es una pantalla con piezas propias, como `components/import/`. Sus tests en `tests/components/check/`.

Archivos nuevos en carpetas que ya existen:

| Capa | Archivos |
|---|---|
| `model/copy/` | `ownership.ts` (propiedad y veredicto, §5), `duplicate.ts` (§10) |
| `model/game/` | `check-search.ts` (§6), `recent-searches.ts` (§8), `price-seen.ts` y su `price-seen-errors.ts` (§11), `currency.ts` (§12) |
| `persistence/sql/game/` | `price-seen.ts` |
| `persistence/mapper/game/` | `price-seen-mapper.ts` |
| `persistence/repository/game/` | `price-seen-repository.ts`, `alternative-names-repository.ts` |
| `service/game/` | `price-seen-service.ts`, `duplicate-service.ts`, `alternative-names-service.ts` |
| `app/(app)/check/` | `check-screen.tsx`, `page.module.css` |
| `app/(app)/games/[id]/` | `buy-section.tsx`, `duplicate-warning-section.tsx` |
| `components/game/` | `PriceSeenList.tsx`, `PriceSeenDialog.tsx`, `BuyNote.tsx` (la línea de la tarjeta) |
| `components/library/` | `DuplicateNotice.tsx` |
| `components/ui/` | `CurrencyPicker.tsx` (`09` la reutiliza en Suscripciones) |
| `hooks/` | `use-check-search.ts`, `use-recent-searches.ts`, `use-currencies.ts`, `use-price-seen-form.ts` |
| `tests/e2e/` | `check.spec.ts`, `duplicates.spec.ts`, `where-to-buy.spec.ts` |

Los precios van en el contexto `game` y no en uno propio: lo anotado es de un juego de la biblioteca (`library_game_id`), se borra con él y viaja en `LibraryGame`. Los servicios nuevos van aparte de `library-service.ts` y `catalog-service.ts` para no agrandar sus dependencias: así sus falsos de `tests/service/game/fakes.ts` no cambian.

### 4. Modelo de datos

| Tabla | Cambio | Por qué |
|---|---|---|
| `library_game` | Suma `warn_duplicate boolean not null default true` | «Avisar si está repetido» es del juego (§10). Los juegos de siempre quedan prendidos. |
| `catalog_game` | Suma `alternative_names text[]`, vacía (`null`) por defecto | Los nombres alternativos de IGDB (§7). `null` es «todavía no se le preguntó a IGDB»; `[]`, «IGDB no tiene ninguno». Así el relleno sabe qué falta. |
| `price_seen` (nueva) | `id`, `user_id`, `library_game_id` (cascada al borrar el juego), `store_id` (obligatoria), `url`, `price numeric(14,2)` con `mode: "number"`, `currency text`, `seen_on date not null`, `created_at`, `updated_at`; índices por `user_id` y `library_game_id` | Lo anotado (§11). `numeric` y no `real`, como las horas: 19.99 vuelve 19.99. 14 dígitos alcanzan para precios en pesos con inflación. |

- Una sola migración generada con `npm run db:generate`, sin SQL a mano: no hace falta llenar nada (los defaults alcanzan y los nombres alternativos se completan solos, §7).
- La regla «precio con moneda» la aplica el modelo, no un `check` de la base: escribirlo pediría SQL crudo (`CLAUDE.md` §VI) y el modelo ya es la única puerta de entrada.
- La columna `intentional_duplicate` que preveía `decisiones.md` §4 no se crea.

**Cómo viaja a `LibraryGame`.** Suma tres campos opcionales: `alternativeNames?` (solo si hay alguno), `warnDuplicate?` (solo si está apagado: vacío es prendido) y `pricesSeen?` (solo si hay algo anotado). Opcionales y omitidos cuando valen lo de siempre, como `hundredPercent`: los tests de repositorio que comparan un `LibraryGame` entero siguen pasando sin cambios. `listLibrary` suma una consulta de `price_seen` con el nombre de la tienda, filtrada por usuario, y los agrupa por juego como las copias; `findById` hace lo mismo para un juego.

### 5. Propiedad y veredicto

`model/copy/ownership.ts`:

- `isOwned(copies)`: alguna copia vigente de tipo propio. Usa `isOwnCopyKind` e `isLost`, que ya existen.
- `ownershipVerdict(copies)` devuelve el primer veredicto que corresponde, en el orden de la spec: `owned`, `family`, `subscription`, `lost`, `none`, junto con la copia que lo justifica (la tienda de la nota sale de ahí). `lost` es «tiene copias y todas están marcadas»; `none`, «no tiene copias».
- Las notas son texto de la interfaz: el modelo devuelve el tipo y la copia; `components/check/check-text.ts` arma la frase con el catálogo.

| Veredicto | Color | Nota |
|---|---|---|
| Ya lo tenés | Lima | Ninguna |
| Prestado por tu familia | Ámbar | «Es de alguien de tu familia de {tienda}. Si salís de la familia, lo perdés.» |
| Por suscripción | Ámbar | «Lo jugás con {tienda}, pero no es tuyo: si cancelás la suscripción, lo perdés.» |
| Ya no lo tenés | Sin color | Según el tipo de la última copia que perdió: Suscripción, «Lo jugaste con {tienda}.»; Familia, «Lo tenías por la familia de {tienda}.»; propia, «Lo tenías en {tienda}.». Siempre sigue «Tu puntaje y tus horas siguen guardados.» |
| No lo tenés | Sin color | «Está en tu biblioteca, en «{estado}».», con el nombre del estado como lo muestra la biblioteca (`useStatusText`) |

- La spec solo fija la nota de Game Pass; las de Familia y propia perdidas siguen el mismo molde para no decir «lo jugaste con» de un juego que se vendió.
- Un juego oculto suma la nota «Lo ocultaste», debajo de la otra.
- **Las copias del resultado:** todas, primero las vigentes, cada una «{tienda} · {tipo} · {mes año}» (sin fecha, sin el último tramo). Las marcadas, tachadas y con «Ya no lo tenés» para lectores de pantalla, porque el tachado solo no se lee. El tipo de una copia Otro con detalle dice el detalle («Regalo»), como en la ficha.

### 6. La búsqueda de «¿Lo tengo?»

`model/game/check-search.ts`:

- `searchLibrary(games, query)` devuelve `{ kind: "tooShort" }` con menos de 2 letras (después de `trim`) o `{ kind: "results", results }`, con todos los juegos (ocultos y sin copias vigentes incluidos) cuyo título o algún nombre alternativo contiene lo escrito, comparando con `normalizeText`.
- **Orden:** primero los títulos que empiezan con lo escrito, después los que lo contienen y al final los que coinciden solo por un nombre alternativo; dentro de cada grupo, alfabético. Quien escribe «civ» busca Civilization VI antes que «Sid Meier's Civilization».
- `use-check-search.ts` guarda el texto, lo sincroniza con `?q=` (con `router.replace`, sin sumar historia) para que recargar o volver muestre lo mismo, y calcula los resultados con `useMemo`. Sin espera entre teclas: es una búsqueda en memoria sobre cientos o pocos miles de juegos.
- «1 resultado en tu biblioteca» y «N resultados en tu biblioteca», con plural del catálogo.

### 7. Nombres alternativos

- **De IGDB:** el campo `alternative_names.name` de cada juego. Se suma a lo que piden `getGame` y `getGamesData`, y el mapper lo pasa a `alternativeNames` (opcional) de `IgdbGameData` y `MatchedGame`. El escritor del catálogo lo guarda en cada alta, importación, sincronización y «Actualizar datos», con `[]` si IGDB no trae ninguno.
- **Relleno de lo que ya está:** `alternative-names-service.ts` con `fillMissing(userId)`. El repositorio lista hasta 500 `igdb_id` de juegos de la biblioteca del usuario cuyo catálogo tiene `alternative_names` vacío (`null`); el adapter suma `getAlternativeNames(igdbIds)`, un solo pedido `fields alternative_names.name; where id = (…); limit 500;`; y el repositorio guarda lo que vino y `[]` en los que IGDB no devolvió, para no volver a pedirlos. 500 es el máximo por consulta de IGDB y alcanza para una biblioteca entera en una o dos visitas.
- **Cuándo:** al abrir «¿Lo tengo?», con `after()`: la página responde con lo que hay y el relleno corre después, sin demorarla. La próxima búsqueda ya encuentra «GTA V». Si IGDB falla, se registra con el logger y queda para la próxima visita; no se muestra nada porque no afecta lo que el usuario está haciendo.
- **Por qué no el cron:** el único cron es el de Steam, y meterle el catálogo mezclaría dos cosas. Tampoco hace falta un cron nuevo: solo importa que los nombres estén cuando se busca.
- Los juegos cargados a mano no tienen nombres alternativos.

### 8. Búsquedas recientes

- `model/game/recent-searches.ts`, puro: `addRecentSearch(list, query)` quita espacios, ignora menos de 2 letras, saca la repetida (comparando con `normalizeText`), pone la nueva primero y deja 4. Si la nueva continúa a la última o la última continúa a la nueva («fros» → «frostpunk»), la reemplaza: así escribir despacio no llena la lista de pedazos.
- **Cuándo se guarda:** al pasar 1 s sin escribir, al apretar Enter y al tocar una búsqueda reciente. Con la constante `RECENT_SEARCH_DELAY_MS`.
- `use-recent-searches.ts` la guarda en `localStorage` (`ludoteca.check.recent`), la lee en un efecto (no en el render, para no romper la hidratación) y descarta un valor que no sea una lista de textos, registrándolo con el logger.
- Tocar una búsqueda reciente pone ese texto en el buscador y muestra su resultado.

### 9. Juego que no está en la biblioteca

- «“Hades II” no está en tu biblioteca», con la línea del diseño «Ni en tus tiendas, ni en tus suscripciones, ni en tu familia de Steam.».
- **«Agregar a tu biblioteca»** es un link a `/add?q=Hades%20II`: el buscador de IGDB arranca con el texto y el alta sigue como siempre, que ya entra en Backlog y sin copias (`decisiones.md` §5). Se descartó agregar directo desde «¿Lo tengo?»: habría que elegir el juego de IGDB igual, y esa pantalla ya existe.
- **«Ya lo tengo en otro lado»** lleva a `/add?q=Hades%20II&copy=new`: al elegir el resultado, el diálogo de agregar arranca con una fila de copia vacía. Si IGDB no lo encuentra, «Cargar a mano» lleva a `/add/manual?title=Hades%20II&copy=new`, con el título puesto y la fila de copia.
- `useCopyRows` suma un parámetro opcional con cuántas filas empiezan; `AddGameScreen` y `ManualGameSection` reciben el texto inicial y si arrancan con copia como props, leídos en la página. Los componentes siguen sin conocer el router.

### 10. Duplicados

**La regla**, en `model/copy/duplicate.ts`:

- `isDuplicate(game)`: dos o más copias vigentes propias y `warnDuplicate` distinto de `false`.
- `listDuplicates(games)`: los duplicados que no están ocultos, alfabéticos, con sus copias vigentes propias. Un juego oculto no entra: no aparece en la biblioteca y el aviso es de la biblioteca (`decisiones.md` §5, «Ocultos»).
- `rearmedGameIds(addedCopies)`: de las copias que acaban de entrar (`libraryGameId` y tipo), los juegos que vuelven a avisar, que son los que recibieron alguna de tipo propio.

**El aviso** (`components/library/DuplicateNotice.tsx`), arriba de la grilla, solo si `listDuplicates` no está vacía:

- Plegado: el ícono de alerta, «N juegos están dos veces en tu biblioteca» (con plural: «1 juego está dos veces…») y un botón «Ver cuáles» con `aria-expanded`. Desplegado, el botón dice «Ocultar la lista».
- Cada juego: el título, sus copias propias vigentes en líneas («Epic Games · Gratis · may 2020»), «Ver el juego» (link a la ficha) y «No avisar más». Al final, «No avisar por ninguno».
- Se calcula sobre toda la biblioteca, no sobre lo filtrado: el aviso no cambia al filtrar.
- Cada acción responde con un aviso flotante (`use-toast`): «No te avisamos más por Civilization VI.» o «No te avisamos más por estos 3 juegos.». El aviso se actualiza solo con el juego que sale, porque la página se refresca.

**«No avisar más» y la ficha:** `duplicate-service.ts` con `setWarning(userId, gameIds, on)`; el repositorio de juegos suma `setDuplicateWarning`, filtrado por usuario, que ignora ids de otro usuario como `setHidden`. La ficha muestra el interruptor «Avisar si está repetido» en todos los juegos, tengan o no dos copias, como pide la spec; el cambio se ve en el propio interruptor.

**Volver a avisar:** toda copia propia que entra en la biblioteca vuelve a prender «Avisar si está repetido» en su juego, venga de donde venga: agregada desde la ficha o desde «Agregar juego», importada (`confirmation-writer.ts`) o sumada por la sincronización de Steam (`steam-sync-writer.ts`). Es el caso que más importa: comprar en Steam algo que ya tenías gratis en Epic.

- **Dónde se decide:** en los tres lugares que insertan copias (`addCopy` de `copy-repository.ts` y los dos escritores), en la misma transacción que el insert. Cada uno toma las filas que de verdad entraron (`insert … on conflict do nothing … returning`, que devuelve solo las insertadas), le pide al modelo `rearmedGameIds` y prende `warn_duplicate` en esos juegos, filtrando por usuario. La regla está en el modelo; el repositorio solo la aplica.
- **Por qué ahí y no en los planes o los servicios:** solo el insert sabe qué copias entraron. Reimportar intenta insertar otra vez las copias que ya estaban y el `on conflict do nothing` las descarta: si la decisión se tomara antes, en el plan, reimportar volvería a prender el aviso de todos los juegos que el usuario ya calló. Además, así no cambian los planes del modelo (`planNewSteamGames`, la confirmación de `04`) ni las firmas de los servicios y escritores, y los tests de `04` y `05` siguen como están.
- **Lo que no lo prende:** una copia Familia o Suscripción; adoptar una copia de Steam a mano (la sincronización le suma el appid, pero no entra una copia nueva); recuperar una copia marcada «Ya no lo tengo»; y un juego nuevo, que ya arranca prendido.

### 11. Dónde comprarlo

**Modelo** (`model/game/price-seen.ts`):

- `PriceSeen`: `id`, `storeId`, `storeName`, `url | null`, `price | null`, `currency | null`, `seenOn`, `addedAt`.
- `validatePriceSeen(details, today)`: un precio sin moneda lanza `PriceCurrencyMissingError` («Elegí la moneda del precio»); una moneda sin precio se descarta (no dice nada solo); la fecha vacía es hoy; una fecha futura lanza `PriceSeenDateInFutureError`. La moneda pasa por `assertCurrencyCode` (§12).
- `latestPriceSeen(list)`: lo anotado más recientemente, por `seenOn` y, si empatan, por `addedAt`.
- `showsWhereToBuy(game)`: sin copias propias vigentes y con algo anotado. Un juego Familia o Suscripción también lo muestra: no es tuyo.
- `priceAge(seenOn, today)`: `null` si se vio hace 30 días o menos; si no, meses calendario enteros (mínimo 1) o años desde 12 meses. Da «Precio de hace 2 meses, puede haber cambiado» o «…de hace 1 año…». Solo se calcula si hay precio.
- `priceParts(price)`: la parte entera y los centavos (vacíos si es entero). El componente los junta con el separador decimal del catálogo, sin separador de miles: «ARS 1000», «USD 19.99» en inglés y «USD 19,99» en español. Sin `Intl`, por la hidratación (la tarjeta se dibuja en el servidor).

**Dónde se ve:**

- Tarjeta de la biblioteca: «Dónde comprarlo: Steam · ARS 1000», o solo la tienda.
- «¿Lo tengo?»: lo más reciente, con «Visto el 5 nov» si tiene precio, el aviso de precio viejo, «Ir a la tienda» si tiene link y «Editar» (link a `/games/{id}#buy`).
- Ficha: sección «Dónde comprarlo» (`id="buy"`) en los juegos sin copias propias vigentes. Lista todo lo anotado, lo más reciente primero, cada uno con su línea, «Ir a la tienda» (si tiene link), «Editar» y «Borrar» (con `ConfirmDialog`). Un juego que pasa a ser propio deja de mostrar la sección, pero lo anotado queda guardado: si pierde la copia, vuelve.
- «Ir a la tienda» abre en otra pestaña con `rel="noopener noreferrer"`.

**El diálogo** (`PriceSeenDialog`, con el `Modal` de Radix que ya existe): tienda (el `StoreSelect` de las copias, con «Otra»), link, precio, moneda (§12) y «Visto el», con «Opcional» en los que lo son. Al editar, si el usuario cambia el precio o la moneda y no tocó la fecha, la fecha pasa a hoy: un precio nuevo se vio hoy, y es lo que hace desaparecer el aviso de precio viejo del escenario «Actualizar el precio». La fecha sigue editable. Guardar responde «Guardado» y borrar «Borrado», con el aviso flotante.

**Servicio** (`price-seen-service.ts`): `add`, `update` y `remove`. Verifica que el juego exista y sea del usuario (`GameNotFoundError`), resuelve la tienda con el `StoreResolver` de las copias (una tienda «Otra» se crea recién después de validar, como en `new-copy.ts`), valida con el modelo y llama al repositorio. Editar o borrar algo que no es del usuario da `PriceSeenNotFoundError`. Una tienda creada solo para un precio no aparece en Tiendas: Tiendas cuenta copias.

### 12. Moneda

- `use-currencies.ts` arma la lista en el navegador: `Intl.supportedValuesOf("currency")` y el nombre de cada una con `Intl.DisplayNames(locale, { type: "currency" })`, con el idioma de la interfaz. Son APIs del navegador, sin dependencia nueva. Si el navegador no tiene `supportedValuesOf` (Safari anterior a 15.4), la lista queda con ARS y USD.
- `model/game/currency.ts`, puro: `PREFERRED_CURRENCIES = ["ARS", "USD"]`, `orderCurrencies` (esas dos primero, el resto por código), `matchesCurrency(option, query)` (código o nombre, con `normalizeText`: «euro» encuentra «EUR · Euro») y `assertCurrencyCode` (3 letras A–Z, `InvalidCurrencyError`).
- **`CurrencyPicker`:** un botón que muestra la elegida («ARS · Peso argentino») o «Elegí la moneda», y al tocarlo despliega, dentro del mismo diálogo, un campo de búsqueda y la lista, con cada opción como `button` de 44 px. Se arma a mano y no con una primitiva de Radix: `CLAUDE.md` limita Radix a la ventana emergente, la barra y los interruptores, y una lista de botones con un buscador alcanza. Un `<select>` nativo no tiene buscador, y `<datalist>` se comporta distinto en cada celu.
- Como la lista y los nombres salen de `Intl`, se dibujan solo después de tocar el botón, del lado del navegador: no pasan por el render del servidor y no hay diferencias de hidratación.
- El servidor no valida contra la lista del navegador (Node puede tener otra): Zod normaliza a mayúsculas y exige 3 letras, y el modelo lo vuelve a verificar.

### 13. Búsqueda de «Agregar juego»

- `search` del adapter manda **un solo pedido a `multiquery`** con dos consultas: `"prefix"`, `where name ~ "…"* & <filtro>; sort total_rating_count desc; limit 10;`, y `"words"`, `search "…"; where <filtro>; limit 10;`. Desde 2 letras, siempre las dos.
- `mergeSearchResults(prefix, words)` (función del adapter, porque es cómo se combinan dos respuestas de IGDB): primero los de `prefix`, después los de `words` que no estaban (por id), hasta 10. «hollow knight» da Hollow Knight y Silksong antes que «Hollow World: Dark Knight»; «hollow kni» encuentra Hollow Knight por el comienzo.
- Se descarta mantener la regla de 3 letras: con 4 o más, `search` sigue sin encontrar palabras a medio escribir («hollow kni»).
- **Hay que verificarlo contra IGDB real** antes de cerrar (con las claves de `.env.local`, como en `04`): que `multiquery` acepte `search` adentro y que `name ~ "hollow kni"*` encuentre Hollow Knight. Si `multiquery` no aceptara `search`, se mandan los dos pedidos a `/games` uno detrás del otro, con la espera de 250 ms entre pedidos, y se avisa.
- **Tests existentes que cambian, con el «sí» de Lucas** (`CLAUDE.md` §IV), recién después de la verificación contra IGDB real: los de los bloques `search` y `search con textos cortos` de `tests/adapter/igdb/igdb-adapter.test.ts` simulan `/games` y fijan la búsqueda vieja. Los que verifican la traducción, los errores, las credenciales y el escapado conservan sus aserciones y cambian solo el endpoint simulado (`/multiquery`) y la forma de la respuesta; «Sugerencias desde tres letras» y «con dos letras también busca por el comienzo del nombre» pasan a buscar la consulta `prefix` dentro del pedido; «desde cuatro letras usa la búsqueda de IGDB», que exige que no se use `name ~`, se reemplaza por los escenarios de `specs/catalogo`. El «sí» cubre solo los tests de ese archivo que fijan la búsqueda vieja; si otro test de la búsqueda se rompe, se frena y se pregunta.
- El IGDB falso de los e2e (`tests/e2e/support/igdb-server.mts`) ya entiende `multiquery`, `search` y `name ~ "…"*`; se le suman nombres alternativos y un juego como «Hollow World: Dark Knight». Es soporte, no un test.

### 14. Validación y errores

- **Zod en las acciones:** ids uuid; tienda (`storeId` o `otherStoreName`, como las copias); link `http` o `https` opcional, hasta 2000 caracteres; precio opcional, número de 0 a 999 999 999 999,99; moneda opcional, `trim` y mayúsculas; fecha opcional `AAAA-MM-DD`; `on` booleano; la lista de ids de «No avisar por ninguno», de 1 a 500.
- **Existencia y dueño:** en los servicios, por el repositorio (`GameNotFoundError`, `PriceSeenNotFoundError`).
- **Invariantes:** en el modelo, con errores con nombre: `PriceCurrencyMissingError`, `InvalidCurrencyError`, `PriceSeenDateInFutureError`. Pasan por el manejador de `shared/` con su texto del catálogo.
- El relleno de nombres alternativos (§7) es el único que no muestra errores: los registra.

### 15. Idiomas

Todos los textos nuevos entran en `es.json` y `en.json` en la misma tarea que los usa: los de «¿Lo tengo?» en `check`, el aviso en `library.duplicates`, la ficha en `game.buy` y `game.duplicateWarning`, el selector en `currency` y los errores en `errors`. Los nombres de las monedas no van al catálogo: salen de `Intl.DisplayNames` en el idioma elegido. Los títulos de los juegos y los nombres alternativos no se traducen (`CLAUDE.md` §VII).

### 16. Tests

- **Modelo:** propiedad, veredicto, búsqueda con nombres alternativos, recientes, duplicados, precio visto, antigüedad del precio y moneda, sin base ni framework. Cada escenario de las cuatro specs que se puede decidir en el modelo tiene ahí un test con su nombre.
- **Repositorio (PGlite):** `price_seen` con alta, edición, borrado y la cascada al quitar el juego; `setDuplicateWarning`; el aviso que vuelve a prenderse al agregar, importar y sincronizar una copia propia, y que no se prende al reimportar una copia que ya estaba; los nombres alternativos que faltan y su guardado; y en cada repositorio «el usuario A no ve ni cambia nada del B».
- **Adapter (MSW):** `alternative_names` en `getGame` y `getGamesData`, `getAlternativeNames` (uno, varios, ninguno, errores) y la búsqueda combinada.
- **Servicio:** con falsos por parámetro, para los tres servicios nuevos.
- **Componentes:** `CheckResult` con cada veredicto, `CheckNoMatch`, `RecentSearches`, `DuplicateNotice` (plegado, desplegado, «No avisar más», «No avisar por ninguno»), `PriceSeenList`, `PriceSeenDialog`, `CurrencyPicker` y la tarjeta con «Dónde comprarlo».
- **E2e** a 390 y 1440 px, y una versión `@i18n` en inglés de cada archivo nuevo: `check.spec.ts`, `duplicates.spec.ts` y `where-to-buy.spec.ts`. Los datos se cargan como en los e2e de `05` (`tests/e2e/support/library.ts`).
- `navigation.spec.ts` y `accessibility.spec.ts` ya visitan `/check`: tienen que seguir pasando sin cambios, ahora con la pantalla real.

## Risks / Trade-offs

- [El relleno con `after()` no corre si la función de Vercel se corta antes] → Queda para la próxima visita: `null` sigue marcando lo que falta. Con 500 juegos por pedido, una biblioteca de 1000 juegos se completa en dos visitas.
- [Un juego de IGDB borrado o fusionado no vuelve en `getAlternativeNames`] → Se guarda `[]` y no se vuelve a pedir; «Actualizar datos» lo pide de nuevo.
- [`multiquery` podría no aceptar `search`] → Se verifica contra IGDB real antes de cerrar la tarea; el plan B (dos pedidos) está escrito en §13.
- [Cambiar el endpoint de la búsqueda obliga a modificar tests del adapter de IGDB] → Lucas ya dio el «sí» para los que fijan la búsqueda vieja (§13); cualquier otro se pregunta.
- [Una sincronización o importación trae de vuelta el aviso de un juego que el usuario calló] → Solo si entra una copia propia nueva, que es justo lo que hay que avisar (§10). Reimportar lo que ya estaba no lo prende, porque el insert lo descarta.
- [`Intl.supportedValuesOf("currency")` trae códigos viejos o raros según el navegador] → Están al final, ordenados por código, y se encuentran con el buscador; ARS y USD siempre primero.
- [La lista de monedas del navegador y la validación del servidor podrían no coincidir] → El servidor solo exige el formato; la lista es una ayuda para elegir.
- [Un aviso de duplicados con muchos juegos] → Plegado no ocupa más que una línea; desplegado es una lista, y «No avisar por ninguno» los saca a todos.
- [Varias pestañas con «¿Lo tengo?» abiertas] → Las búsquedas recientes se leen al abrir la pantalla; una pestaña puede pisar lo que guardó la otra. Es una ayuda, no un dato.
- [La biblioteca entera en «¿Lo tengo?» con los nombres alternativos] → Son textos cortos y pocos por juego; con miles de juegos, decenas de KB más.

## Migration Plan

1. La migración de esta etapa (columna `warn_duplicate`, columna `alternative_names` y tabla `price_seen`) se aplica con el deploy, como las anteriores. No borra ni cambia nada existente.
2. Los nombres alternativos de los juegos que ya están se completan solos la primera vez que Lucas abre «¿Lo tengo?» en producción (§7); los juegos nuevos ya llegan con ellos.
3. **Vuelta atrás:** volver al deploy anterior. Las columnas y la tabla nuevas no molestan al código viejo, que no las lee; no hace falta deshacer la migración.
4. No hace falta configurar nada fuera del repo: IGDB ya está configurado.
