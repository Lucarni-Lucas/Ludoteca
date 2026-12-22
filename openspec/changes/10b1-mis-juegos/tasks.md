# Tasks

Los nombres entre comillas son escenarios de las specs del cambio, y cada uno lleva al menos un test con ese mismo nombre. Los «§» remiten a `design.md`.

Cada texto nuevo o cambiado de la interfaz entra en `es.json` y en `en.json` dentro de la misma tarea (§12), y el test de los catálogos lo verifica.

**Tests existentes:** solo se cambian los de `design.md` §11, cada uno en la tarea que lo nombra.

- **Al tocarlos:** los e2e pasan a leer sus textos del catálogo con `t()`.
- **Al borrar uno:** se reemplaza por un test del comportamiento nuevo.
- **Desde el 22 de diciembre de 2026:** el sí incluye los que describen el paso a dos renglones, las medidas en px que pasan a rem y la lista entre 700 y 1023 px.
- **Cualquier otro:** si una tarea necesita cambiar un test que no está en §11, se frena y se pregunta.
- **La excepción a `t()`:** la frase con «Agregá» de los dos «Llamado a la acción» va escrita en el test (§11).

**Sin migraciones** y sin dependencias nuevas.

**Nada de `10b2`:** ninguna tarea suma acciones a la selección ni deja lugares para ellas.

**Verificación:** cada tarea corre los tests afectados (`npx vitest related <archivos> --run`) y los e2e de lo que toca, a 390 y 1440 px (`npx playwright test tests/e2e/<pantalla>.spec.ts --project=mobile-es --project=desktop-es`). Las que tocan `styles/tokens.css` corren toda la suite de Vitest.

## 1. Las reglas, en el modelo

- [x] 1.1 «Mostrar ocultos» cuenta como filtro (§3): `hasActiveFilters`, `clearedFilters` y el nuevo `countActiveFilters` en `model/game/filters.ts`, y las cantidades de «Ocultos» en `countLibraryOptions`. `usedTags` ordena con `compareText` en lugar de `localeCompare`.
  - Tests que cambian: los tres de «Limpiar» con «Mostrar ocultos», en `filters.test.ts`, `marks-and-hidden.test.ts` y `use-library-filters.test.ts`.
  - Tests nuevos: «Cuántos filtros hay en el celu» (la tienda y la marca dan 2; tres tiendas dan 1; un rango da 1), e «Índice e Indie» en `tag-filter.test.ts`.
  - Verificar: `npx vitest related src/model/game/filters.ts src/model/game/summary.ts src/model/game/tags.ts --run`.
- [x] 1.2 `model/game/status-selection.ts` con las reglas de la tabla de §3, `openGroup` en `LibraryView` con su parámetro `open`, y `setStatusSelection` en `useLibraryFilters`. «Limpiar» también cierra el grupo.
  - Tests nuevos en `status-selection.test.ts`: «Estados de dos grupos», «Abrir otro grupo con un estado elegido», «Sacar un estado de otro grupo», «Cambiar de grupo sin estados elegidos», «Sumar un grupo entero» y «Volver a Todos». Bordes: sacar el último estado deja el grupo abierto entero, tocar un estado de un grupo entero, y los estados sin juegos no se ofrecen salvo que estén elegidos.
  - Tests nuevos de la URL: ida y vuelta con `open`, un valor inválido se ignora, y un link viejo con `status` o `group` deduce el grupo abierto.
  - Verificar: `npx vitest related src/model/game/status-selection.ts src/model/game/filter-params.ts src/hooks/use-library-filters.ts --run`, con el test de ida y vuelta de hoy sin cambios.
- [x] 1.3 `summarizeCopies` en `model/copy/` y `formatCardHours` en `model/game/library-game.ts` (§6).
  - Tests nuevos: una vigente, varias, ninguna, todas perdidas, y una vigente con una perdida; horas de 0, 5.3, 999.96, 1024 y 12345.6, con los dos separadores. `formatHours` y sus tests no cambian.
  - Verificar: `npx vitest related src/model/game/library-game.ts src/model/copy/copy.ts --run`.

## 2. Las piezas

- [x] 2.1 `useAnchoredPopover` e `InfoNote`, con la separación y la alineación opcionales de `placePopover` (§5). `AbandonNote` pasa a usar `InfoNote` sin cambiar a la vista.
  - Tests nuevos en `popover-position.test.ts`: menú alineado a la izquierda, a la derecha y corrido por el borde de la pantalla. Los de hoy no cambian.
  - Verificar: `npx vitest related src/components/ui/popover-position.ts src/components/game/AbandonNote.tsx --run` y `npx playwright test tests/e2e/statuses.spec.ts`, con los del «i» sin tocar.
- [x] 2.2 `Menu`, `Chip`, `SegmentedControl` y `RadioList` en `components/ui/`, con `tests/components/ui/popover-polyfill.ts` (§5).
  - Tests nuevos en `tests/components/ui/`: abre y dibuja su contenido; las flechas mueven el foco sin elegir; Enter elige; el buscador aparece con más de 8 opciones y no distingue tildes; `SegmentedControl` siempre tiene una elegida.
  - Verificar: `npx vitest run tests/components/ui`.
- [x] 2.3 `Modal` con `sheet` (§5): manija que se arrastra, `CloseWatcher` si existe, y 620 px en la PC. Las demás ventanas no cambian.
  - Tests nuevos: arrastrar la manija cierra, un arrastre corto no; el pedido de volver cierra; sin `CloseWatcher` no falla.
  - Verificar: `npx vitest related src/components/ui/Modal.tsx --run` y `npx playwright test tests/e2e/help.spec.ts tests/e2e/accessibility.spec.ts`.
- [x] 2.4 `EmptyState`, `Chest` y `SleepingTuki` (§2), con los dibujos de `design/tukiteca/assets/` copiados tal cual.
  - Verificar: `npm run typecheck` y `npm run lint`. Sus tests llegan con las pantallas que los usan (6.1 y 6.2).

## 3. La tarjeta y la fila

- [x] 3.1 Portada con el puntaje, título con las horas y estado con el punto (§6): `GameCover`, `GameCard` y `StatusBadge`.
  - Tests que cambian: los de «Puntaje con etiqueta» y «Puntaje alto» en la tarjeta, de `score-label.test.tsx`.
  - Tests nuevos: «Puntaje alto», «Puntaje con etiqueta» y «Mil horas», que también prueba «1,024 h» en inglés.
  - Verificar: `npx vitest related src/components/game/GameCard.tsx src/components/status/StatusBadge.tsx --run` y `npx playwright test tests/e2e/score-labels.spec.ts tests/e2e/played-hours.spec.ts tests/e2e/journal.spec.ts`, sin tocar ninguno de los tres.
- [x] 3.2 El renglón de las copias, fuera del link (§6): las copias con su ventanita, las marcas, el carrito y el «i». Se borran `CopyChips`, `BuyNote`, `abandonSpace` y `copy.notBought`.
  - Tests que cambian: los de §11 en `GameCard.test.tsx`, `abandon-note.test.tsx`, `buy-note.test.tsx` y `copy-texts.test.tsx`; en e2e, «Segunda copia» y «Agregar con dos copias» de `library.spec.ts`, «Tarjeta de la biblioteca» de `where-to-buy.spec.ts` y «el «i» no tapa las etiquetas de copias» de `statuses.spec.ts`.
  - Tests nuevos: «Copia de suscripción», «Copia de otro tipo», «Juego sin copias», «Agregado sin copias», «Dos copias» (e2e en el celu: no abre la ficha), «Tarjeta de la biblioteca», «Carrito en el celu» (e2e: queda dentro de la pantalla) y «Nada anotado». «Agregado con copia» ya existe en `catalog-service.test.ts` y no cambia.
  - En `docs/decisiones.md` §5, la fila «Comprar algo de «Quiero jugarlo»» pasa a decir «Sin copias».
  - Verificar: `grep -rn "Sin comprar\|notBought" src docs/decisiones.md` no da nada; `npx playwright test tests/e2e/library.spec.ts tests/e2e/where-to-buy.spec.ts tests/e2e/statuses.spec.ts`.
- [x] 3.3 La grilla de 6 columnas y la lista, todas del mismo alto (§2, §6), y «Tu Lilarka» arriba del título.
  - Tests que cambian: «Grilla en la PC» y «Lista en el celu» de `library.spec.ts`.
  - Tests nuevos: «Título largo» (e2e: se corta y las dos tarjetas miden lo mismo), filas del mismo alto en el celu con y sin copias, y «Resumen», que ya existe en el modelo, sobre la pantalla.
  - Verificar: `npx playwright test tests/e2e/library.spec.ts tests/e2e/accessibility.spec.ts`, y comparar con `PC-MisJuegos.html` y `Celu-MisJuegos.html`.

## 4. La barra, los filtros y el orden

- [x] 4.1 Los grupos y el renglón de estados en la PC (§3): `StatusFilters` con «Todo «X»», los estados y «También». Por ahora, si no entran, bajan de renglón.
  - Tests que cambian: los de `StatusFilters` en `filters.test.tsx`, los 2 de `inactive-statuses.test.tsx` y «Orden en los filtros» de `statuses.spec.ts`.
  - Tests nuevos: «Grupo entero» y «Varios estados» sobre el componente, y los cinco escenarios de «Estados de varios grupos» en e2e, en `library-filters.spec.ts`.
  - Verificar: `npx vitest related src/components/library/StatusFilters.tsx --run` y `npx playwright test tests/e2e/library-filters.spec.ts tests/e2e/statuses.spec.ts`.
- [x] 4.2 Los filtros de la PC en su barra (§2): `FilterBar` con un menú por filtro, las secciones con su pregunta y sus dos aspectos, el texto del filtro activo y «Limpiar filtros». Se va la columna del costado, con `--filter-column-width`. En `tokens.css`, el comentario que anunciaba el cambio de `StatusBadge` para `10b` pasa a decir `10d` (§10).
  - Tests que cambian: los de `FilterPanel` en `filters.test.tsx`, `store-filter-hidden.test.tsx`, el de los ocultos en `library-screen.test.tsx`, y en e2e «Solo ocultos y el filtro por marcas», los de filtros de `help.spec.ts`, `help-placement.spec.ts` y `review-and-tags.spec.ts`, y «Ver los juegos sin interés…» de `import.spec.ts`.
  - Tests nuevos: «Una tienda», «Tres tiendas», «Un filtro en la PC», «Limpiar» y «Limpiar con los ocultos a la vista»; los textos de cada rango en los dos idiomas.
  - En `docs/decisiones.md` §5, la fila de los ocultos suma que «Mostrar ocultos» cuenta como filtro y se limpia.
  - Verificar: toda la suite de Vitest y los e2e nombrados, más `library-filters.spec.ts`.
- [x] 4.3 La hoja de filtros del celu (§2): `MobileFilters` con el campo del título, los estados, «Limpiar» y «Ver N juegos», y el número en el botón «Filtros». Se borra `GroupTabs`.
  - Tests que cambian: los de `MobileFilters` y `GroupTabs` en `filters.test.tsx`.
  - Tests nuevos en e2e: «Pantalla de filtros del celu», «Los mismos filtros en el celu» y «Cuántos filtros hay en el celu». En componentes, un grupo entero que viene de la URL se ve con sus estados elegidos.
  - Verificar: `npx vitest related src/components/library/MobileFilters.tsx --run`, con `game-texts.test.tsx` sin cambios, y `npx playwright test tests/e2e/library-filters.spec.ts` y `npx playwright test tests/e2e/narrow-english.spec.ts --project=mobile-en`.
- [x] 4.4 El orden y el campo del título (§5): `LibrarySort` con un botón que abre un menú o una hoja, y `TitleFilter`. Se borra `LibraryToolbar`.
  - Tests que cambian: los de `LibraryToolbar` en `filters.test.tsx` y los del título y el orden en `library-screen.test.tsx` y `library-screen-offline.test.tsx`.
  - Tests nuevos: «Ordenar por puntaje en el celu» (e2e), y en la PC, elegir con el teclado aplica, cierra y vuelve al botón.
  - Verificar: `npx vitest related src/components/library/LibrarySort.tsx src/components/library/TitleFilter.tsx --run` y `npx playwright test tests/e2e/library-filters.spec.ts tests/e2e/pwa.spec.ts`.
- [x] 4.5 La barra fija (§4): `LibraryBar` en los dos anchos y `--shell-top-height` medida en `ShellFrame`.
  - Tests nuevos en e2e: «Al bajar con muchos juegos», «Al bajar en la lista del celu» y la barra debajo de la franja sin conexión.
  - Verificar: `npx vitest related "src/app/(app)/app-shell.tsx" --run` y `npx playwright test tests/e2e/library-filters.spec.ts tests/e2e/navigation.spec.ts tests/e2e/pwa.spec.ts tests/e2e/accessibility.spec.ts`; comparar con `PC-AlBajar.html` y `Celu-AlBajar.html`.
- [x] 4.6 Lo que no entra en un renglón (§4): `fitInRow`, `useFittingItems`, «Más estados» y los filtros que pasan a «Más filtros». La ruta de prueba que carga juegos (`tests/e2e/support/db-server.mts`) suma la opción de repartirlos en estados propios, ampliando el SQL de soporte que ya tiene.
  - Tests nuevos: de `fitInRow`, entran todos, faltan algunos, los elegidos primero y lo elegido que no entra; en e2e, «Veinte estados en Dejado», «Elegir uno de «Más estados»» y una ventana de 1024 px sin desplazamiento horizontal, con todos los filtros a mano.
  - Verificar: `npx playwright test tests/e2e/library-filters.spec.ts`; comparar con `PC-MuchosEstados.html`.

## 5. Selección y repetidos

- [x] 5.1 La selección con la barra nueva (§7): la barra en la PC, las dos partes en el celu, las casillas, el marco y el foco. Hace solo lo de hoy.
  - Tests que cambian: los de `SelectionBar` en `filters.test.tsx` y los de la selección en `library-screen.test.tsx` y `library-screen-offline.test.tsx`.
  - Tests nuevos: en la barra solo hay «Ocultar» y «Cancelar»; el foco va a «Cancelar» y vuelve a «Seleccionar»; en el celu, la barra de secciones no se ve mientras se selecciona (e2e).
  - Verificar: `npx vitest related src/components/library/SelectionBar.tsx --run` y `npx playwright test tests/e2e/library.spec.ts tests/e2e/pwa.spec.ts`; comparar con `PC-Seleccion.html` y `Celu-Seleccion.html`.
- [x] 5.2 El aviso de repetidos y su ventana u hoja (§8), y el `Toast` por encima del velo.
  - Tests que cambian: los de `DuplicateNotice.test.tsx`, el de los repetidos en `library-screen-offline.test.tsx` y los de `duplicates.spec.ts` que leen el aviso o abren la lista.
  - Tests nuevos: «Varios duplicados», «Ver la lista», «Sin duplicados» y «Aviso en el celu»; con dos juegos, «No avisar más» deja la ventana abierta y se ve el aviso; con el último, se cierra (e2e).
  - En `docs/decisiones.md` §5, la fila «Juegos repetidos» deja de decir «plegado».
  - Verificar: `npx vitest related src/components/library/DuplicateNotice.tsx src/components/ui/Toast.tsx --run` y `npx playwright test tests/e2e/duplicates.spec.ts`; comparar con `PC-Repetidos.html` y `Celu-Repetidos.html`.

## 6. Sin juegos, sin resultados y carga

- [x] 6.1 Sin juegos (§8): `LibraryEmpty` con el cofre.
  - Tests que cambian: «Biblioteca vacía» de `LibraryEmpty.test.tsx`, el último de `LibraryGrid.test.tsx`, el primero de `library-screen.test.tsx`, los tres de `import.spec.ts`, «Encabezado en la PC» de `navigation.spec.ts` y los dos «Llamado a la acción».
  - Tests nuevos: «Cuenta nueva» (sin barra, filtros ni orden) y «Biblioteca vacía». «Desde la navegación» ya existe y no cambia.
  - Verificar: `npx vitest related src/components/library/LibraryEmpty.tsx --run` y `npx playwright test tests/e2e/navigation.spec.ts tests/e2e/import.spec.ts tests/e2e/accessibility.spec.ts`, más `npx playwright test tests/e2e/add.spec.ts --project=desktop-en`; comparar con `Celu-Vacio.html`.
- [x] 6.2 Sin resultados (§8): `NoResults` con el fantasma, y un solo «Limpiar filtros» a la vista.
  - Test: «Combinación vacía», en `filters.test.tsx` y en e2e, que verifica que hay un solo botón.
  - Verificar: `npx playwright test tests/e2e/library-filters.spec.ts`; comparar con `PC-SinResultados.html` y `Celu-SinResultados.html`.
- [x] 6.3 La carga (§9). Antes de escribirla, verificar con el service worker activo que al abrir y al recargar llega `Sec-Fetch-Dest: document`, y al navegar, `empty`; si no es así, se frena y se pregunta. Después, el `Suspense` de `page.tsx` y `LibraryLoading`.
  - Tests nuevos: «Conexión lenta» (e2e, desde Suscripciones con la base trabada), los bloques quietos con «reducir movimiento», y `page.tsx` con cada valor del encabezado.
  - Verificar: `npx playwright test tests/e2e/library-filters.spec.ts tests/e2e/pwa.spec.ts tests/e2e/database.spec.ts tests/e2e/duplicates.spec.ts`, con `pwa` y `database` sin cambios; comparar con `PC-Cargando.html` y `Celu-Cargando.html`.

## 7. Cierre

- [x] 7.1 Verificar la definición de terminado de CLAUDE.md:
  - cada escenario de las cinco specs con cambios y de `catalogo` tiene su test con el mismo nombre;
  - `npm run lint`, `npm run typecheck` y `npm run build` sin errores;
  - los e2e de Mis juegos pasan en 390 y 1440 px, en español y en inglés;
  - cada pantalla de §1 comparada con su diseño, también a 360, 1024 y 1280 px;
  - `git diff main -- tests` muestra cambios en tests existentes solo en los de §11;
  - `grep` de lo borrado (`GroupTabs`, `LibraryToolbar`, `CopyChips`, `BuyNote`, `fullScreen`, `filter-column-width`) sin resultados en `src`;
  - ningún issue nuevo en SonarQube y todas las tareas marcadas.

## 8. Los documentos de lo que se suma

Los grupos 8 a 14 son los cambios que el usuario pidió el 22 de diciembre de 2026, después de probar la vista previa. Cada punto lleva al menos un commit propio.

- [x] 8.1 Las specs, `design.md`, estas tareas y `docs/decisiones.md`, antes que el código.

## 9. Un solo renglón de estados

- [x] 9.1 `fitInTwoSides` y `useFittingItems` con dos lados, «y N más» con su menú, y «Más estados» marcado cuando deja afuera un elegido (§4). Se borra el paso a dos renglones.
  - Tests que cambian: los de §11 en `fit-in-row.test.ts`.
  - Tests nuevos: del reparto (entra todo; un lado no usa su mitad; los dos llenos; lo que sobra lo usa el otro; los elegidos primero); en componentes, «Sacar uno de «y N más»», el último cierra el menú y deja el foco en el renglón, y «Más estados» marcado con su estado elegido; en e2e, «Muchos elegidos en el grupo abierto», «Muchos elegidos en otro grupo» y «Los dos lados llenos».
  - Verificar: `npx vitest related src/components/library/StatusFilters.tsx src/hooks/use-fitting-items.ts --run` y `npx playwright test tests/e2e/library-filters.spec.ts`.

## 10. El tamaño según la pantalla

- [x] 10.1 Los tokens, los módulos y los dibujos en `rem`, y el tamaño de `html` (§13). Hasta 1536 px nada cambia a la vista.
  - Tests nuevos: ningún CSS de `src/` con medidas en px que no sean las excepciones de §13; `iconSize`.
  - Verificar: toda la suite de Vitest, y comparar píxel por píxel cada pantalla antes y después en 390 y 1440 px.
- [x] 10.2 Lo que JavaScript calcula en px: menús, ventanitas, renglones que miden y barra fija.
  - Tests nuevos: los márgenes de `placePopover` con otro tamaño, y en e2e «Notebook de 1440 px», «Monitor de 1920 px», «Monitor ultraancho» y «Zoom del navegador».
  - Verificar: todas las pantallas en 1440, 1920, 2560 y 3440 × 1440, y con zoom de 150 % y 200 %.

## 11. La grilla de 700 a 1023 px y el campo del título

- [x] 11.1 La grilla desde 700 px, también en la carga y en la selección (§14).
  - Tests nuevos en e2e: «Grilla en una tablet», con la selección, y sigue la lista en 699 px.
  - Verificar: `npx playwright test tests/e2e/library.spec.ts tests/e2e/library-filters.spec.ts tests/e2e/accessibility.spec.ts`.
- [x] 11.2 «Filtrar por título…» entero en 1024 y 1032 px (§4).
  - Test nuevo en e2e: «El campo del título en una ventana mediana», en español y en inglés.
  - Verificar: `npx playwright test tests/e2e/library-filters.spec.ts`.

## 12. La velocidad

- [x] 12.1 Medir sin cambiar nada (§15): tocar un grupo, elegir y sacar un estado, escribir en el título, cambiar el orden, abrir un menú, elegir juegos en «Seleccionar», bajar por la lista y hacer zoom, con la CPU normal y 4 veces más lenta. Lo que existe también en `main`, comparado con `main`.
- [x] 12.2 Arreglar lo que la medición muestra, y nada más. Sin dependencias nuevas y sin cambiar lo que se ve ni cómo funciona. Si no se llega a la meta sin eso, se frena y se muestran las opciones.
- [x] 12.3 Volver a medir y dejar en §15 la tabla con el antes y el después. Sin tests que midan milisegundos.

## 13. La primera visita sin service worker

- [x] 13.1 Encontrar la causa y contarla (§16). Si el arreglo es chico, hacerlo en su propio commit; si no, pasa a `10b2`.
  - Verificar: unas 30 primeras visitas sin ninguna que quede sin service worker, y `npx playwright test tests/e2e/pwa.spec.ts`.

## 14. Cierre de lo que se suma

- [x] 14.1 Otra vez la 7.1, con las specs nuevas, en 390, 820, 1032, 1440 y 1920 px, y el CI en verde.

## Workflow follow-up

- La suite completa corre en el CI del PR. Si falla, se arregla antes de archivar.
- No se archiva hasta que el usuario vuelva a probar la vista previa y lo diga. `/opsx:archive 10b1-mis-juegos` va en el mismo PR, y fusiona el usuario con el CI en verde.
- Después sigue `10b2-seleccionar-varios`.
