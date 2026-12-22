# Design

## Context

El porqué está en `proposal.md`. Acá va cómo está hoy la pantalla y qué condiciona el cambio.

**Mis juegos hoy:**

- `app/(app)/library/page.tsx` trae todo del servidor (juegos, estados, preferencias) y le pasa a `LibraryScreen` la biblioteca entera. Filtrar, ordenar y contar corre en el navegador con funciones de `model/game/`. No hay `loading.tsx` en ninguna pantalla.
- `LibraryScreen` también lo usa la página sin conexión (`app/offline/offline-app.tsx`), con los datos de la copia del dispositivo.
- Los filtros viven en la URL: `useLibraryFilters` la escribe con `history.replaceState`, y `parseLibraryView` y `serializeLibraryView` la traducen. El filtro por estado son dos listas que se suman: `statusIds` y `groups`.
- `GameCard` es un solo DOM para los dos anchos. La tarjeta entera es un link, y el «i» del abandono va afuera, ubicado encima con un lugar reservado.
- Las ventanitas de hoy (`HelpTip` y `AbandonNote`) usan el `popover` del navegador, y `placePopover` las ubica. Las ventanas usan `Modal`, sobre Radix Dialog: en el celu es una hoja y en la PC una ventana, solo con CSS.

**Condiciones:**

- `10a-marco` dejó los tokens del sistema, el corte único en 1024 px y las barras fijas. No se escribe ningún color a mano.
- Ninguna dependencia nueva, ninguna primitiva de Radix nueva y ninguna carpeta nueva (§5).
- Sin migración, sin acciones nuevas en el servidor y sin cambios en la copia sin conexión.
- El 21 de diciembre de 2026 el usuario decidió, antes de este diseño:
  - «Mostrar ocultos» cuenta como filtro y se limpia (§3);
  - la carga con Tuki dormido aparece solo al llegar desde otra pantalla de la app (§9);
  - los documentos que decían «Sin comprar» y «aviso plegado» se actualizan (delta de `catalogo` y `docs/decisiones.md`);
  - los tests de §11, y la excepción de «Agregar juego» (§8).

## Goals / Non-Goals

**Goals:**

- Que Mis juegos se vea como `design/tukiteca/` en 390 y en 1440 px, y que lo que hay en el medio se resuelva con la guía.
- Que las piezas que se repiten (menú, chip, ventanita, hoja, pantalla vacía) queden hechas una vez, para `10b2`, `10c` y `10d`.
- Que los links guardados de hoy sigan andando.

**Non-Goals:**

- Nada de `10b2-seleccionar-varios`: ni cambiar estado, etiquetas o quitar a varios, ni «Elegir los N», ni «Deshacer», ni mantener apretado. Tampoco se dejan botones deshabilitados ni lugares reservados para eso.
- Rediseñar las ventanas de la ficha y de las otras pantallas, aunque usen `Modal`.
- Las sugerencias del buscador de arriba (`10c`) y el tema claro (`10d`).

## Decisions

### §1. Pantallas del diseño que se implementan y en qué difieren

Todas de `design/tukiteca/pantallas/`.

| Pantalla | Qué se implementa | En qué difiere del diseño |
|---|---|---|
| `PC-MisJuegos.html` | La grilla, la barra de controles y el aviso de repetidos. | Las tiendas van en orden alfabético, como hoy; el diseño las ordena por cantidad. |
| `PC-AlBajar.html` | Las barras fijas y la etiqueta del puntaje prendida. | Ninguna. |
| `PC-Filtro.html`, `PC-Rango.html` | Los menús de los filtros. | Los «?» de Familia, Otro, Ya no lo tengo, Sin fin y Oculto siguen al lado de su opción: los pide la spec de `navegacion` y no están dibujados. Los tipos de copia sin juegos se siguen ofreciendo, con 0: la guía solo saca estados y tiendas. |
| `PC-Estado.html`, `PC-DosGrupos.html`, `PC-MuchosEstados.html` | Los grupos, el renglón de estados, «También» y «Más estados». | Si lo elegido no entra ni con «Más estados», el renglón pasa a dos (§4). El punto de Sin empezar es naranja, como en el dibujo, aunque sus estados propios sigan en gris. |
| `PC-Orden.html`, `PC-Ocultos.html` | El orden y «Más filtros». | El orden aplica y cierra; los ocultos aplican y no cierran, como los demás filtros. |
| `PC-Copias.html` | La ventanita de las copias. | Las copias perdidas van tachadas (spec, no dibujado). |
| `PC-Seleccion.html` | La barra en el lugar de los filtros, las casillas y el marco. | Solo «N seleccionados», «Ocultar» o «Volver a mostrar» y «Cancelar». Lo demás es de `10b2`. |
| `PC-Repetidos.html`, `Celu-Repetidos.html` | El aviso y su lista. | Cada copia dice también cuándo la conseguiste (spec), y las copias siguen en su orden de hoy. |
| `PC-Cargando.html`, `Celu-Cargando.html` | La carga. | Se suma Tuki dormido al lado del consejo (spec). Los controles se ven, pero no se pueden tocar. |
| `PC-SinResultados.html`, `Celu-SinResultados.html` | El fantasma. | «Limpiar filtros» aparece una sola vez, abajo del fantasma: el de la barra se esconde mientras no hay resultados, porque dos controles no hacen lo mismo. |
| `Celu-MisJuegos.html`, `Celu-AlBajar.html` | La lista y la fila fija. | Los botones de 28 px tienen una caja real de 44 × 44. |
| `Celu-Filtros.html`, `Celu-FiltrosEntera.html`, `Celu-Ocultos.html` | La hoja de filtros. | Los tipos de copia muestran su cantidad (spec). |
| `Celu-Orden.html` | La hoja del orden. | Solo está dibujado «Recientes»; los otros nombres cortos son «Puntaje», «Horas», «Duración» y «Título». |
| `Celu-Seleccion.html` | «× 2 seleccionados» arriba y la acción abajo. | Solo Ocultar o Volver a mostrar, a todo el ancho. |
| `Celu-Vacio.html` | El cofre. | Ninguna. En la PC no está dibujado: mismo armado, con el dibujo de 150 px que pide `EmptyState`. |
| `Celu-SinConexion.html` | Ya está desde `10a`. | Seleccionar queda deshabilitado, como hoy. |
| Sin dibujo: 1024 a 1279 px | La barra de la PC con menos lugar. | El campo del título se achica hasta 140 px, y los filtros que no entran pasan a «Más filtros» (§4). |

Son de `10b2` y no se tocan: `PC-CambiarEstado`, `PC-Etiquetas`, `PC-Quitar`, `PC-QuitarMuchos`, `PC-Aviso`, `Celu-CambiarEstado`, `Celu-Etiquetas`, `Celu-EtiquetasQuitar`, `Celu-Quitar` y `Celu-Aviso`.

### §2. Componentes de `src/components/library/`

| Componente | Qué pasa |
|---|---|
| `LibraryGrid` | Se reusa. Cambian las separaciones y el ancho mínimo de columna (188 px, 6 columnas en 1440). |
| `FilterPanel` | Se reusa como contenido de la hoja del celu. Cada filtro pasa a ser una sección con su pregunta («¿Dónde lo tenés?»), y la barra de la PC usa esas mismas secciones dentro de cada menú. |
| `OptionFilter`, `RangeFilter`, `HiddenFilter` | Se reusan con dos aspectos: `menu` (casillas o radios en filas) y `sheet` (chips que bajan de renglón; los ocultos, en filas). La lógica no cambia. |
| `MobileFilters` | Se reescribe por dentro: hoja del sistema, campo del título, estados sin separar por grupo, y «Limpiar» abajo. Conserva su nombre y sus props, así `game-texts.test.tsx` no se toca. |
| `StatusFilters` | Se reescribe: los grupos en una píldora y el renglón de estados (§3, §4). |
| `LibrarySort` | Se reescribe: un botón que abre un menú o una hoja, en lugar del `select` nativo. |
| `SelectionBar` | Se reescribe con el diseño nuevo. Sus props y lo que hace no cambian. |
| `DuplicateNotice` | Se reescribe: un aviso de un renglón que abre la lista en `Modal`. |
| `LibraryEmpty`, `NoResults` | Se reescriben sobre `EmptyState`, con el cofre y el fantasma. |
| `LibraryToolbar` | Se borra. Lo reemplaza `LibraryBar`, la barra fija con todos los controles. |
| `GroupTabs` | Se borra. En el celu los estados se eligen en la hoja. |

**Nuevos en `components/library/`:** `LibraryLayout` (el armado de la pantalla, el mismo con los juegos y mientras cargan), `LibraryBar`, `FilterBar` (los filtros de la PC), `FilterSection` (cada filtro con su pregunta), `TitleFilter` (el campo, en la barra y en la hoja) y `LibraryLoading`.

**Nuevos en `components/ui/`:** `Menu`, `MenuSearch`, `Chip`, `SegmentedControl`, `RadioList`, `OptionRow` (la fila con casilla o radio), `IconField` (el campo con dibujo), `InfoNote` (la ventanita de la tarjeta) y `EmptyState`. **En `components/art/`:** `Chest` y `SleepingTuki`, copiados de `design/tukiteca/assets/`.

**Fuera de `library/`:** `GameCard` se reescribe; `CopyChips` y `BuyNote` se borran, y su contenido pasa a ventanitas; `AbandonNote` queda como un `InfoNote` con su texto; `StatusBadge`, que solo usa la tarjeta, suma el punto y el tamaño chico.

### §3. El filtro por estado con varios grupos

**Qué se guarda.** Los estados elegidos siguen en las dos listas de hoy, `statusIds` y `groups` (grupos enteros), y en los mismos parámetros de la URL (`status` y `group`). Se suma un dato: **qué grupo está abierto**. No es un filtro, porque abrir un grupo no cambia la lista cuando hay otra cosa elegida. Por eso va en `LibraryView`, al lado del orden, como `openGroup?: StatusGroup`, y en la URL como `open`.

- Va en la URL, y no en un `useState`, para que al volver de una ficha se vea el mismo renglón.
- Es opcional y no aparece si falta: la ida y vuelta de la URL de `tests/hooks/use-library-filters.test.ts` sigue igual.
- Un link viejo (`?status=…` o `?group=…`) no trae `open`. En ese caso el grupo abierto se deduce: el primero de `groups` o, si no hay, el del primer estado elegido.

**Las reglas** son funciones puras en `model/game/status-selection.ts`, sobre `{ statusIds, groups, openGroup }`:

| Acción | Qué queda |
|---|---|
| Abrir un grupo sin nada elegido, o con solo el grupo abierto entero | El grupo nuevo entero, en lugar del anterior |
| Abrir un grupo con otra cosa elegida | Solo cambia `openGroup`; la lista no cambia |
| Tocar «Todo «En curso»» | En curso entra en `groups` y salen sus estados sueltos |
| Tocar un estado de un grupo entero, en la PC | El grupo sale de `groups` y queda ese estado |
| Tocar un estado ya elegido, o la «×» de «También» | Sale. Si no queda nada elegido, el grupo abierto se ve entero |
| Tocar «Todos», o «Limpiar filtros» | Todo vacío y ningún grupo abierto |

De ahí sale una sola regla que se cumple siempre: con un grupo abierto y nada elegido, ese grupo está entero en `groups`. Así la lista se filtra igual que hoy, sin mirar `openGroup`.

**«También»** muestra lo elegido que no es del grupo abierto, estados sueltos o grupos enteros, cada uno con su «×».

**En el celu** no hay grupo abierto. Un grupo entero que venga de la URL se ve con todos sus estados elegidos, y tocar uno lo saca y deja los demás.

**Qué se ofrece:** `filterableStatuses` no cambia (tiene sus tests). Una función nueva saca de esa lista los estados sin juegos, salvo los elegidos. Las cantidades siguen a «Ocultos», como hoy; el resumen de arriba no.

**«Mostrar ocultos» cuenta.** `hasActiveFilters` da verdadero con `include`, y `clearedFilters` vuelve siempre a `NO_FILTERS`. `countActiveFilters` cuenta uno por filtro, y sirve para el número de «Filtros» en el celu y para el de «Más filtros» en la PC. Reemplaza lo que decía `04` design.md §22.

*Alternativa descartada:* guardar solo ids de estados y expandir cada grupo. Un grupo entero dejaría de incluir los estados que se crean después, y los links con `group` cambiarían de significado.

### §4. La barra fija y lo que no entra

- **Dónde.** `LibraryBar` es `position: sticky` debajo del bloque de arriba de `10a`, con fondo `--bg` y la línea de abajo a todo el ancho. El título y el resumen quedan afuera y se van al bajar. En el celu, la pantalla usa 16 px de costado, como el dibujo y las barras de `10a`.
- **El alto de arriba** cambia si aparece la franja sin conexión, que puede ocupar uno o dos renglones. `ShellFrame` lo mide con `ResizeObserver` y lo deja en `--shell-top-height`. El valor inicial sale de `tokens.css`, así el primer dibujo ya está bien. La hoja de filtros usa la misma variable para llegar hasta debajo de la barra.
- **Un renglón sin deslizar.** `useFittingItems` mide los chips y el lugar, y `fitInRow` (función pura) decide cuáles entran:
  - en los estados, los elegidos y «También» entran primero; los que faltan van a «Más estados», con cuántos son;
  - en los filtros, los últimos pasan a ser secciones de «Más filtros»;
  - si lo elegido no entra ni así, el renglón baja a dos: manda «siempre a la vista».
- **Con un menú abierto no se vuelve a medir.** El texto de un chip cambia mientras se elige («Tienda: Steam»), y si el chip se mudara, se llevaría el menú. Se mide al cerrarlo.
- **«Más estados»** aplica y cierra, porque la fila elegida pasa al renglón. Para elegir otro, se vuelve a abrir.

*Alternativa descartada:* una cantidad fija de estados a la vista. Los nombres los escribe el usuario y no miden lo mismo.

### §5. Menús, ventanitas y hojas

**No hace falta ninguna primitiva de Radix ni otra dependencia.**

| Pieza | Con qué se hace | Dónde |
|---|---|---|
| Menú de la PC (`Menu`) | `popover` del navegador, como `HelpTip` | Filtros, orden, «Más estados» |
| Ventanita (`InfoNote`) | `popover` del navegador, como `AbandonNote` | Copias, carrito, «i» |
| Hoja y ventana (`Modal`) | Radix Dialog, el que ya se usa | Filtros y orden en el celu; repetidos en los dos |

**Menús y ventanitas:**

- `useAnchoredPopover` reúne lo que hoy hace `AbandonNote`: abrir, ubicar y seguir al botón si la página se mueve. `placePopover` suma dos opciones, la separación (8 px en los menús) y a qué borde se alinea. Sin ellas da lo mismo que hoy, así que sus tests no cambian.
- El navegador ya resuelve cerrar al tocar afuera o con Esc, volver al botón y dejar un «?» abierto encima de un menú sin cerrarlo.
- El contenido de un menú se dibuja al abrirlo. El de una ventanita está siempre en la página, como hoy: es corto, y los tests del «i» lo leen sin abrirlo.
- Las flechas mueven el foco entre las opciones, y Enter o la barra espaciadora eligen. `RadioList` usa botones con `role="radio"` y no `input` nativos: con los nativos, la primera flecha ya elegiría y cerraría el menú del orden.
- Con más de 8 opciones, el menú suma un buscador, que usa `normalizeText`.
- jsdom no tiene `popover`. Los tests de menús usan un ayudante, `tests/components/ui/popover-polyfill.ts`, que cada test instala; el comportamiento real lo prueban los e2e.

**Hojas y ventanas:** `Modal` suma `sheet`, que le da el aspecto del sistema (manija, velo, radios) y, desde 1024 px, la ventana de 620 px de `PC-Repetidos.html`. Las demás ventanas de la app no cambian. `fullScreen`, que solo usaba `MobileFilters`, se borra.

- La hoja se cierra con la «×», el velo, Esc y arrastrando la manija. La manija no es un botón: hace lo mismo que la «×» y no recibe el foco.
- El botón de volver del celu usa `CloseWatcher`, si el navegador lo tiene (Chrome de Android). Donde no existe (iPhone, Firefox), volver sale de la pantalla, como hoy.

**El orden** es un solo botón para los dos anchos: en la PC abre el menú y en el celu, la hoja. Lo decide el ancho en el momento de tocarlo, así el servidor y el navegador dibujan lo mismo.

*Alternativas descartadas:* Radix Popover o Dropdown Menu, porque suman dependencias para algo que el navegador ya hace en esta app; y `anchor-name` de CSS, que no todos los navegadores tienen.

### §6. La tarjeta y la fila

- **Sigue siendo un solo DOM.** El link a la ficha envuelve la portada y los dos primeros renglones. El tercero, con las copias y los botones, va afuera, porque un botón no puede ir dentro de un link; se ubica encima con CSS. Así tocar «2 copias» no abre la ficha.
- **Tres renglones siempre**, con alto fijo aunque estén vacíos y texto cortado con «…». El link conserva su nombre de hoy («Ver la ficha de Hades»), y el «i», el suyo («Por qué dejaste…»).
- **Las copias:** `summarizeCopies`, en `model/copy/`, decide entre una tienda, una cantidad, «Sin copias» y «Ya no lo tenés». Cuenta solo las vigentes; la ventanita las lista todas, con las perdidas tachadas. `copyCardParts` se queda, porque da el detalle de una copia Otro.
- **Las horas:** desde 1000 se redondean al entero y llevan separador de miles, «1.024 h» en español y «1,024 h» en inglés. Debajo de 1000 quedan como hoy, «5.3 h». Va en una función nueva, `formatCardHours`: `formatHours` también llena un campo del formulario de horas. El separador sale del catálogo y no de `Intl`, por la hidratación, como el de los precios.
- **La portada** suma el puntaje («★ 9.8 · Excelente», sin «/10»), la casilla y el marco de selección, y pierde el año en la grilla. Queda punteada en cualquier juego sin copias y a 0.55 de opacidad si está oculto.
- **El marco de selección** sale 3 px de la portada, y `content-visibility` recorta lo que sale de la tarjeta. La tarjeta lleva un relleno que lo deja entrar, compensado con margen.

### §7. La selección

Hace lo mismo que hoy, con `useSelection` y `setHiddenAction` sin cambios.

- **En la PC**, la barra ocupa el lugar de los filtros; los grupos, el título y el orden siguen.
- **En el celu**, «× 2 seleccionados» ocupa la fila fija, y la acción va abajo, en el lugar de la barra de secciones. Esa barra se esconde con `:has()`, para que no quede debajo recibiendo el foco.
- Al empezar, el foco pasa a «Cancelar», y al terminar vuelve a «Seleccionar».

### §8. Sin juegos, sin resultados y repetidos

- **Sin juegos:** el cofre, «Tu cofre está vacío», la frase «Agregá tu primer juego, o traé los que ya tenés en otra tienda.» y dos links, «Agregar juego» e «Importar tu biblioteca». Sin barra, filtros ni orden.
- **Excepción aprobada por el usuario (21 de diciembre de 2026):** CLAUDE.md pide que en una misma pantalla dos controles no hagan lo mismo. «Agregar juego» se repite en la pantalla sin juegos: está en la barra de arriba y debajo del cofre. La excepción vale solo para ese botón en esa pantalla.
- **Sin resultados:** el fantasma con «Limpiar filtros». La barra sigue a la vista.
- **Repetidos:** el aviso muestra el texto largo en la PC y el corto en el celu. La ventana queda abierta después de «No avisar más» y se cierra sola cuando no queda ninguno. El `Toast` pasa por encima del velo y suma `aria-live`, para que se vea y se anuncie con la ventana abierta.

### §9. La carga

`page.tsx` pide los datos y envuelve la pantalla en un `Suspense` con `LibraryLoading`:

- si se llega desde otra pantalla de la app, no espera: el navegador ve la carga mientras el servidor trae los juegos;
- si se abre la app o se recarga, espera los datos antes de responder, como hoy. Es lo que necesita «Página lenta»: el service worker da por vencida la página a los 6 s solo si todavía no llegó nada.

Las distingue el encabezado `Sec-Fetch-Dest`: vale `document` al abrir o recargar y `empty` en los pedidos de la app. Con cualquier otro valor, o sin él, se espera. El armado es el mismo en los dos casos, para que actualizar los datos después no vuelva a crear la pantalla ni cierre una ventana abierta.

`LibraryLoading` es un componente del navegador: en el servidor, sus textos esperarían a la base, que es donde se guarda el idioma elegido.

*Alternativa descartada:* `loading.tsx`. Next empieza a responder enseguida también al abrir la app, y el celu con señal mala vería a Tuki dormido en lugar de la copia guardada.

### §10. Tokens

- **Espacios** (pregunta abierta de `10a`): `src` se queda con los nombres en px. Las pantallas rediseñadas usan solo los ocho pasos del sistema (4, 8, 12, 16, 24, 32, 48 y 64), más los 20 px de costado que la guía pide para las hojas. Renombrarlos tocaría casi 100 archivos sin cambiar nada a la vista.
- **`StatusBadge` sigue con `--color-status-*`.** `10a` preveía pasarlo a `--status-*` acá, pero los valores son los mismos y cambiar los nombres rompería `StatusBadge.test.tsx`. Pasa a `10d`, donde el tema claro lo necesita.
- **Medidas nuevas:** el alto inicial del bloque de arriba, la columna mínima de 188 px y el ancho de los menús. Se borra `--filter-column-width`.

### §11. Tests

**Existentes que cambian, con el sí del usuario.** Cada caso borrado se reemplaza por el mismo caso con lo nuevo, y los e2e que se tocan leen sus textos con `t()`.

*Unitarios y de componentes:*

- `tests/components/library/filters.test.tsx`: los casos de `FilterPanel` (buscan la sección por su pregunta), `StatusFilters`, `GroupTabs` (pasan a la hoja del celu), `LibraryToolbar` (título y orden), `MobileFilters` y `SelectionBar`.
- `tests/components/library/library-screen.test.tsx`: la invitación, el filtro por título, los ocultos y la selección.
- `tests/components/library/library-screen-offline.test.tsx`: el título, el orden, la selección y los repetidos.
- `tests/components/library/store-filter-hidden.test.tsx`: las tiendas se leen del menú.
- `tests/components/library/tag-filter.test.tsx`: solo si cambia cómo se encuentra la sección.
- `tests/components/library/DuplicateNotice.test.tsx`: los casos que abren la lista.
- `tests/components/library/LibraryEmpty.test.tsx`: «Biblioteca vacía».
- `tests/components/library/LibraryGrid.test.tsx`: «conserva la invitación a agregar el primer juego».
- `tests/components/game/GameCard.test.tsx`: «Juego sin copias», «muestra la etiqueta de cada copia», «Copia de otro tipo» y «muestra «Otro» si la copia no tiene detalle».
- `tests/components/game/abandon-note.test.tsx`: «un juego sin abandono no lo muestra ni reserva su lugar» y «reserva su lugar al final de la fila de copias».
- `tests/components/game/buy-note.test.tsx`: los 6 casos de la tarjeta. Los de «¿Lo tengo?» no cambian.
- `tests/components/game/score-label.test.tsx`: «Puntaje con etiqueta: la tarjeta muestra «9.8/10 · Excelente»» y, con un sí aparte (21 de diciembre de 2026), «Puntaje alto: con el interruptor apagado no hay etiqueta»: solo cambia el valor esperado, de «9.8/10» a «9.8».
- `tests/components/copy/copy-texts.test.tsx`: los 2 casos que dibujan `CopyChips`.
- `tests/components/status/inactive-statuses.test.tsx`: los 2 de «Orden en los filtros».
- `tests/model/game/filters.test.ts`: «no cuenta «Mostrar ocultos» como filtro para limpiar».
- `tests/model/game/marks-and-hidden.test.ts`: ««Limpiar» conserva «Mostrar ocultos»».
- `tests/hooks/use-library-filters.test.ts`: «limpiar conserva el orden y «Mostrar ocultos»». El orden se sigue conservando.

*e2e (`tests/e2e/`):*

- `library.spec.ts`: «Grilla en la PC», «Lista en el celu», «Segunda copia», «Agregar con dos copias», «Solo ocultos y el filtro por marcas» y `openFilters`.
- `duplicates.spec.ts`: los que leen el aviso o abren la lista.
- `where-to-buy.spec.ts`: «Tarjeta de la biblioteca».
- `help.spec.ts`: «la ayuda está en el formulario a mano y en los filtros».
- `help-placement.spec.ts`: la parte de los filtros.
- `review-and-tags.spec.ts`: «Una etiqueta», «Combinada con el estado» y «Sin etiquetas».
- `statuses.spec.ts`: «Orden en los filtros» y «el «i» no tapa las etiquetas de copias».
- `import.spec.ts`: «Ver los juegos sin interés…», «Biblioteca vacía», «Retomar la revisión» y «Descartar la revisión».
- `navigation.spec.ts`: «Encabezado en la PC», que busca «Agregar juego» dentro de la barra.
- `add.spec.ts`, «Formulario sin título», también tiene el sí, pero no hace falta tocarlo: el botón en inglés sigue diciendo «Add a game».

**Los dos «Llamado a la acción»**, con un sí aparte (21 de diciembre de 2026). Buscaban el link «Agregá tu primer juego», que la spec cambia por «Agregar juego». Pasan a buscar la frase «Agregá tu primer juego, o traé los que ya tenés en otra tienda.», escrita en el test y sin `t()`: leída del catálogo dejaría de probar el voseo. Lo que ya comprueban se conserva:

- `tests/components/layout/nav-texts.test.tsx`: el link «Agregar juego» lleva a `/add`.
- `tests/e2e/navigation.spec.ts`: el link se ve, y no aparecen «Agrega» ni «Añade».

**Que tienen que pasar sin cambios:** `StatusBadge.test.tsx`, `status-names.test.tsx`, `status-edit.test.ts`, `sort-and-summary.test.ts`, `game-texts.test.tsx`, `popover-position.test.ts`, `offline-app.test.tsx`, `pwa.spec.ts`, `database.spec.ts`, `score-labels.spec.ts`, `journal.spec.ts`, `played-hours.spec.ts`, `accessibility.spec.ts`, `narrow-english.spec.ts` y los del «i» en `statuses.spec.ts`. Si alguno falla, se arregla el código o se pregunta.

**Nuevos:** cada escenario de las specs tiene su test con el mismo nombre (reparto en `tasks.md`). Los e2e de la barra y de los filtros van en `library-filters.spec.ts`, y los de las tarjetas, en `library.spec.ts`. Para «Veinte estados en Dejado», la ruta de prueba que hoy carga N juegos (`tests/e2e/support/db-server.mts`) suma la opción de repartirlos en estados propios. Amplía el SQL de soporte que ya tiene; el código de la app no suma SQL.

### §12. Textos de los catálogos

| Clave | es | en |
|---|---|---|
| `library.eyebrow` | Tu Lilarka | Your Lilarka |
| `library.search` / `searchPlaceholder` | Filtrar por título / Filtrar por título… | Filter by title / Filter by title… |
| `library.sort.short.*` | Recientes, Puntaje, Horas, Duración, Título | Recent, Score, Hours, Length, Title |
| `library.empty` / `emptyHint` | Tu cofre está vacío / Agregá tu primer juego, o traé los que ya tenés en otra tienda. | Your chest is empty / Add your first game, or bring the ones you already have in another store. |
| `library.emptyAction` | Agregar juego | Add a game (igual) |
| `library.loading.tip` | Consejo: podés traer tu biblioteca de Steam desde Importar. | Tip: you can bring in your Steam library from Import. |
| `library.card.copies` | 2 copias | 2 copies |
| `library.card.noCopies` / `allLost` | Sin copias / Ya no lo tenés | No copies / You no longer have it |
| `library.card.copiesInfo` | {summary}: dónde tenés {title} | {summary}: where you have {title} |
| `library.card.buyInfo` | Dónde comprar {title} | Where to buy {title} |
| `library.card.thousandsSeparator` | . | , |
| `library.duplicates.short` | 2 juegos repetidos | 2 duplicate games |
| `library.duplicates.hint` | Estos juegos tienen más de una copia tuya. Si las tenés a propósito, tocá «No avisar más». | You have more than one copy of these games. If that’s on purpose, choose “Stop warning”. |
| `filters.questions.*` | ¿En qué estado? · ¿Dónde lo tenés? · ¿Cómo lo tenés? · ¿Cuánto dura? · ¿Cuánto lo jugaste? · ¿Qué puntaje le pusiste? | What status is it in? · Where do you have it? · How do you have it? · How long is it? · How much have you played? · What score did you give it? |
| `filters.names.*` | Tienda, Cómo lo tenés, Duración, Horas jugadas, Puntaje, Etiquetas, Más filtros | Store, How you have it, Length, Hours played, Score, Tags, More filters |
| `filters.active.*` | {name}: {value} · {name} · {count} | (igual) |
| `filters.range.*` | 5–15 h · 40 h o más · hasta 5 h | 5–15 h · 40 h or more · up to 5 h |
| `filters.endlessHint` | Los juegos sin fin no tienen duración: quedan afuera. | Endless games have no length, so they’re left out. |
| `filters.statusGroups` / `statusesOf` | Grupo de estados / Estados de «{group}» | Status group / Statuses in “{group}” |
| `filters.wholeGroup` / `also` | Todo «{group}» / También | All “{group}” / Also |
| `filters.remove` | Quitar el filtro {name} | Remove the {name} filter |
| `filters.moreStatuses` | Más estados | More statuses |
| `filters.find.*` | Buscar estado… · Buscar tienda… · Buscar etiqueta… | Find a status… · Find a store… · Find a tag… |

**Se borran:** `copy.notBought`, `library.duplicates.hideList`, `filters.durationSource` y los títulos viejos de los filtros (`filters.duration`, `played`, `score`, `store` y `kind`).

## Risks / Trade-offs

- [El service worker podría pedir la página sin `Sec-Fetch-Dest: document`] → «Página lenta» y «Base que no responde al abrir la Biblioteca» fallarían. Se verifica al empezar la tarea 6.3, antes de escribir la pantalla de carga.
- [Con el armado de §9, actualizar los datos podría volver a crear la pantalla] → Un e2e nuevo toca «No avisar más» con la ventana abierta y verifica que sigue abierta.
- [Un `overflow` en un contenedor rompe el `sticky`] → Los e2e «Al bajar con muchos juegos» y «Al bajar en la lista del celu».
- [Antes de que corra el JavaScript no se sabe cuántos estados entran] → El renglón nace cortado en el borde y se acomoda al medir. Se nota solo con muchos estados y una conexión lenta.
- [Las zonas de 44 px del tercer renglón pisan parte del link] → Es lo que pide la guía; el resto de la fila sigue abriendo la ficha.
- [Una ventanita o dos por tarjeta son más nodos en una biblioteca grande] → Están ocultas y son cortas, y `content-visibility` sigue. Se mira con los 214 juegos de prueba.
- [En iPhone y Firefox, volver no cierra una hoja] → Es como hoy, y quedan la «×», el velo y la manija.
- [`5.3 h` lleva punto decimal y `1.024 h`, punto de miles] → No se confunden: los decimales son siempre uno y aparecen solo debajo de 1000. Pasar a coma en español cambiaría `journal.spec.ts`; se puede decidir en `10c` para toda la app.
- [Es una etapa grande] → Las tareas van de las piezas a la pantalla, y cada una deja la app andando.

## Migration Plan

1. **Sin migración de base ni configuración nueva.** La vista previa del PR se puede probar apenas termina.
2. **Los links guardados** con `status`, `group` y los demás filtros siguen andando. Uno nuevo con `open`, abierto en la versión anterior, ignora ese dato.
3. **Si hay que volver atrás**, se revierte el PR: no queda nada en la base ni en el dispositivo.
