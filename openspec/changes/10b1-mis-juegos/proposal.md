# Proposal

## Why

La pantalla de la biblioteca no convence (`docs/ux-pendientes.md`): los filtros ocupan una columna entera, las tarjetas tienen altos distintos según cuántas copias tenga el juego, y el título pelea por el lugar con el puntaje. `10a-marco` dejó listos el nombre, los colores y las barras. Esta etapa rediseña Mis juegos sobre esa base.

La `10b` va en dos partes, y no más: `10b1-mis-juegos`, que es esta y cambia cómo se ve y cómo se filtra, y `10b2-seleccionar-varios`, con las acciones sobre varios juegos.

## What Changes

- **PC:** se va la columna de filtros. Arriba quedan los grupos de estados, el filtro por título y el orden; debajo, los filtros con menú y Seleccionar. Todo queda fijo al bajar.
- **Celu:** una fila fija con Filtros, el orden y Seleccionar. Los filtros y el orden se abren en hojas, con los mismos filtros que en la PC.
- **Estados de varios grupos:** se pueden ver juntos, por ejemplo, «Lo probé» y «En pausa». Los elegidos de otros grupos quedan en el mismo renglón; si no entran, en «y N más».
- **Tarjetas y filas parejas:** tres renglones fijos. Las copias se resumen («Steam», «2 copias») y «Dónde comprarlo» pasa a ser un carrito. Las dos cosas se ven completas en una ventanita.
- **Juegos repetidos:** el aviso abre una ventana en la PC y una hoja en el celu.
- **Carga, sin juegos y sin resultados** con sus dibujos: Tuki dormido, el cofre y el fantasma.

Después de probar la vista previa (22 de diciembre de 2026) se suma, en el mismo PR:

- **Un solo renglón de estados**, siempre: el grupo abierto y «También» se lo reparten.
- **Tamaño según la pantalla, en toda la app:** desde 1536 px de ancho, todo crece en proporción (1,25 veces en 1920).
- **Tarjetas en grilla desde 700 px**, con las barras y las hojas del celu hasta 1023.
- **«Filtrar por título…» entero** en las ventanas de 1024 a 1279 px.
- **Velocidad con una biblioteca grande:** lo que se toca responde en menos de 100 ms, medido con 405 juegos con portada.
- **La primera visita sin service worker:** se busca la causa y, si el arreglo es chico, se hace acá.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `navegacion`: el tamaño de todas las pantallas según el ancho de la ventana.
- `biblioteca`: la grilla y la lista, las copias, el filtro por estado y la combinación de grupos, dónde van los filtros, las barras fijas, la carga, sin juegos y sin resultados.
- `duplicados`: la lista se abre en una ventana o en una hoja.
- `donde-comprarlo`: en Mis juegos, un carrito con su ventanita.
- `puntaje`: con la etiqueta prendida, la tarjeta dice «9.8 · Excelente», sin «/10».
- `importacion`: el texto del acceso con la biblioteca vacía.
- `catalogo`: la tarjeta de un juego recién agregado sin copias dice «Sin copias», y no «Sin comprar».
- `pwa`: la copia para usar sin conexión se guarda también cuando la primera visita coincide con la activación del service worker.

## Fuera de alcance

- **`10b2-seleccionar-varios`:** cambiar el estado, etiquetar y quitar varios juegos, «Deshacer», «Elegir los N» y mantener apretado para seleccionar. En esta etapa, Seleccionar hace lo de hoy (ocultar y volver a mostrar), con la barra del diseño nuevo.
- **La ficha, «¿Lo tengo?» y Agregar** (`10c`), y las sugerencias del buscador de arriba.
- **El tema claro** (`10d`). Los colores salen de los tokens, así que no se escribe ninguno a mano.

## Impact

- **Diseño:** `design/tukiteca/`, sección «10b · Mis juegos» de `LEEME.md`. Lo que se decidió después del repaso está en `PC-DosGrupos.html`, `PC-Copias.html`, `PC-Rango.html` y `Celu-FiltrosEntera.html`. Las pantallas marcadas `10b2` no se implementan todavía.
- **Datos:** sin migración ni acciones nuevas en el servidor. Filtrar y ordenar sigue siendo en el cliente, con las funciones del modelo.
- **Sin conexión:** Mis juegos se ve igual, con la franja de siempre, y Seleccionar queda deshabilitado.
- **Documentos:** se actualizan las filas de `docs/decisiones.md` §5 que hablan de «Sin comprar», del aviso plegado de los repetidos y de los ocultos.
- **Tests:** el usuario dio su sí (21 de diciembre de 2026) para cambiar los tests de la biblioteca que dependen de lo que cambia: la columna de filtros, las pestañas de estado, las tarjetas, el aviso de repetidos y la selección. El mismo día sumó los de la pantalla sin juegos, los del orden y el campo del título, y los tres de «Limpiar» con «Mostrar ocultos». La lista, archivo por archivo, está en `design.md`. Lo que se borra se reemplaza por un test del comportamiento nuevo. Los e2e que se tocan leen sus textos del catálogo con `t()`. El 22 de diciembre de 2026 sumó los que describen el paso a dos renglones, las medidas en px que pasan a rem y la lista entre 700 y 1023 px. Cualquier otro test se cambia solo con un sí nuevo.
