# Tukiteca

Todos tus juegos en un solo lugar.

Este es el sistema de diseño de Tukiteca, la app que se llamaba Ludoteca: colores, tipografías, espacios y reglas para que todas las pantallas se vean y se sientan parte de lo mismo. Es la primera versión, armada en diciembre de 2026 a partir de los colores de la app actual (`src/styles/tokens.css`), de los nombres de `docs/tukiteca-nombres.md` y de lo que no convence de `docs/ux-pendientes.md`. Lo que todavía falta decidir está al final, en «Pendiente».

## Esencia

Tukiteca guarda la colección de juegos de una persona: lo que tiene, dónde lo tiene y qué le pareció. La usa alguien que juega mucho y quiere su colección ordenada sin hacer trabajo de más, sobre todo desde el celu.

Cómo tiene que sentirse, en tres palabras:

- **Cercana.** Quien entra es bienvenido y está en su propia isla: guarda los juegos que quiera, como quiera y sin ataduras, y dice lo que piensa con libertad. La app no juzga ni reta.
- **Clara** (de claridad). Se entiende a simple vista. Acá «clara» quiere decir fácil de entender, no luminosa: no habla del tema claro ni del brillo de los colores.
- **Viva.** Una isla selvática que tiene vida y respira, no una isla desierta en medio de la nada.

Y una regla para las tres: **juguetona, pero nunca infantil.** El tucán y la selva dan calidez; las pantallas de trabajo (listas, formularios, filtros) quedan limpias y fáciles de leer.

## Nombres y voz

Tres nombres propios, que no se traducen:

| Nombre | Qué es | Dónde aparece |
|---|---|---|
| Tukiteca | La app | El logo, la pantalla de entrada, «Acerca de» |
| Tuki | El tucán que ayuda | Sus propios momentos (abajo) |
| Lilarka | La colección de cada persona | Poco: el encabezado de la colección, compartir y el resumen del año. Nunca en un botón |

- **Lo que se toca lleva nombre claro; lo que tiene identidad lleva nombre propio.** En la navegación dice «Mis juegos», no «Lilarka».
- **Quién habla.** Los mensajes del sistema hablan como la app, en plural y sin festejos: «No pudimos guardar el juego. Revisá tu conexión y probá de nuevo.», «Guardado». Tuki habla en primera persona solo en sus momentos, siempre con su dibujo al lado: «¡Tuki! Uno más terminado. ¿Cuál sigue?».
- **Tuki nunca te reta por no jugar**, ni te apura. Sugiere, no ordena.
- **Español rioplatense con voseo** («Agregá», «¿Lo tengo?») y un inglés natural, no traducido palabra por palabra.
- **Cada sección, una pregunta corta; cada botón, un verbo que dice qué hace.** Los usuarios leen poco: nada que dependa de un párrafo de explicación.

## Los dos temas

| Tema | Cuándo | Fondo |
|---|---|---|
| Selva de noche (`dark`) | Por defecto | Gris casi negro con un toque de verde, para que las portadas resalten |
| Selva de día (`light`) | Si el sistema del usuario está en modo claro | Gris verdoso, como niebla, con tarjetas blancas |

La app sigue el modo del sistema operativo; si el sistema no dice nada, usa la selva de noche. Cada color cumple **el mismo papel en los dos temas**: solo cambia su valor, para que se lea bien sobre cada fondo.

**El lima es el mismo en los dos temas.** Como fondo de un botón lleva texto oscuro encima; como texto sobre la selva de día pasa a oliva (`accent-text`), porque el lima sobre fondo claro no se lee.

## Color

**El verde lima es el color de Tukiteca.** Identifica a la app y marca lo actual: lo que estás jugando ahora y la acción principal de cada pantalla. Los demás colores son los de los estados (naranja, gris, celeste, rojo y lila) y pesan todos lo mismo: ninguno es más importante que otro, y ninguno es un simple detalle.

Los colores salen de Tuki, el tucán toco: el verde de la selva, el naranja del pico, el celeste del ojo y el rojo y el lila de las franjas de su panza.

| Papel | Token | Para qué |
|---|---|---|
| Fondo | `bg` | La página |
| Superficies | `surface`, `surface-raised` | Tarjetas y barras; lo que flota |
| Bordes | `border`, `border-strong` | Las tarjetas se separan con borde, no con sombra |
| Texto | `text`, `text-soft`, `text-muted` | Principal, de apoyo, secundario |
| Acción principal | `accent`, `on-accent`, `accent-hover` | **Una sola por pantalla**, por ejemplo «+ Agregar juego» |
| Lo que se puede elegir | `track`, `track-border` | El grupo de estados, los filtros, los chips, el orden y los botones de acción |
| Lo elegido | `selected`, `on-selected`, `shadow-selected` | El segmento, filtro o chip activo |
| Tildes | `check`, `on-check` | Casillas y opciones marcadas |
| Foco | `focus` | Contorno de foco y marco de lo seleccionado en la grilla |
| Carga | `skeleton` | Los bloques que ocupan el lugar del contenido mientras carga |
| En curso | `status-playing`, `status-paused` | Jugando (verde) y En pausa (verde más hondo) |
| Sin empezar | `status-wish`, `status-backlog` | Quiero jugarlo (naranja) y Backlog (gris) |
| Terminado | `status-finished` | Completado y Jugado (celeste) |
| Dejado | `status-dropped`, `status-tried` | Abandonado (rojo) y Lo probé (lila) |
| Avisos y errores | `warning`, `danger` | Los mismos naranja y rojo de los estados |
| Tuki | `tuki-*` | Solo en el dibujo de Tuki y en el ícono; iguales en los dos temas |

Reglas:

- Cada color de estado se usa como texto sobre su propio fondo suave (`status-*` sobre `status-*-bg`). Todos pasan 4.5:1 en los dos temas.
- **El color nunca es lo único que dice algo**: cada etiqueta de estado lleva su nombre escrito.
- El verde es la acción principal **y** «En curso». No se usa verde para otra cosa (ni para «guardado», que es texto común).
- Los estados que crea el usuario toman el color de su grupo.
- **Todo lo que se puede elegir lleva el mismo fondo** (`track`), y lo elegido se resalta igual en toda la app (`selected`): blanco con una sombra suave en la selva de día, blanco en la de noche. Nunca negro, y nunca verde, para que no se confunda con «En curso».
- **En la selva de día hay un solo blanco**: tarjetas, ventanas y lo elegido, sobre el fondo niebla. Nada de dos blancos distintos.
- Sin degradés, brillos ni sombras de colores.

## Tipografía

| Familia | Cuándo |
|---|---|
| Bricolage Grotesque (títulos) | Títulos de pantalla, de sección y de la ficha de un juego. Le da calidez a la marca |
| Inter (texto) | Todo lo demás: texto, botones, etiquetas |
| JetBrains Mono (datos) | Números (horas, puntajes, precios) y rótulos en mayúsculas encima de un bloque |

Las tres son de Google Fonts. Los estilos de títulos, texto y datos están en la sección de tipografía. Nunca más de tres tamaños distintos en una misma tarjeta.

## Espacio y forma

- Espacios en pasos de 4 px (`space-1` a `space-16`). Las tarjetas de la grilla se separan con `space-4`; las secciones, con `space-8`.
- Radios redondeados pero no blandos: `radius-sm` para botones y campos, `radius-md` para tarjetas, `radius-lg` para ventanas, `radius-pill` para etiquetas y filtros activos.
- Las portadas son siempre 3:4.
- Todo lo que se toca mide al menos 44 px (`touch-target`).

## Tuki

Tuki es un tucán toco de caricatura, con contorno oscuro. La cabeza y el pico son lo más grande: el cuerpo es corto, se inclina hacia atrás con la espalda curva y le asoman las plumas del ala. La cola es larga y termina en dos puntas, y en la cabeza tiene un copete de tres plumas. **Nunca un cuerpo ovalado y derecho**: eso lo vuelve un pingüino.

Sus colores son iguales en los dos temas:

- **Cuerpo, cabeza y cola:** `tuki-body`, con la espalda en `tuki-body-shade`. Ala: `tuki-wing`, con las plumas en `tuki-wing-shade`.
- **Cara, garganta y pecho:** `tuki-cream`, con un borde ondulado amarillo (`tuki-beak-light`) donde termina el pecho.
- **Debajo de la panza:** una franja roja (`tuki-red`) y una lila (`tuki-lila`), una al lado de la otra.
- **Ojo:** grande, con el aro `tuki-eye`, la pupila oscura y un brillo. Ninguna línea debajo del ojo: lo hace ver viejo.
- **Pico:** `tuki-beak`, con el lomo y la parte de abajo en `tuki-beak-light`, una línea `tuki-beak-line` a lo largo y la punta negra (`tuki-beak-tip`).
- **Patas:** `tuki-feet`. **Contorno:** `tuki-outline`, y alrededor un borde de calcomanía `tuki-cream`, que solo se nota sobre el tema oscuro.

Los dibujos están en el grupo de recursos «Tuki»: de siempre, contento con el pico abierto, con los ojos cerrados, dormido y festejo.

- **Contento** también es el saludo: el «¡Hola!» lo dice la burbuja de al lado, no un ala levantada.
- **Dormido** va en la carga: hecho una bolita sobre la rama, con la cabeza hundida, el pico apoyado y las patas apenas asomando.
- **Festejo** es contento con el pico bien abierto y papelitos en los cinco colores de los estados. Por ahora va en los logros grandes (el primer juego, la primera importación terminada, cada juego al 100%), con «¡Tuki!» en la burbuja; se confirma cuando se dibujen esas pantallas. El trofeo de Detalles sigue en cada juego que marcás como Completado.

**Dónde aparece:** las pantallas vacías, la carga (dormido hecho una bolita), la presentación, los festejos («¡Tuki!») y, más adelante, como asistente (etapa `13-tuki`) y al comparar colecciones con amigos (etapa `12-amigos`).

**Dónde no aparece:** en listas, formularios, filtros ni barras. Tampoco como decoración de fondo.

Las versiones anteriores de Tuki, las pruebas del ícono y los detalles de videojuego están en el lienzo «Tuki: ícono y poses».

## Ícono

Un cofre del tesoro abierto sobre el verde lima (`#c8f25a`, el `accent` del tema de noche), igual en los dos temas: Tukiteca es el cofre de Tuki, y de la tapa salen tres juegos en abanico, celeste (`#8ec5ff`) a la izquierda, rojo (`#e5483a`) en el medio y lila (`#b79cff`) a la derecha. El cofre es de madera (`#a87649`, con el interior `#5e3c22` y una veta `#7d532f`), con herrajes y cerradura dorados (`#ffc93c`) y el mismo contorno oscuro que Tuki (`tuki-outline`).

No se le cambian los colores ni el orden de los juegos, ni se le agregan sombras u otros elementos. El archivo está en el grupo de recursos «Icono». Tuki no va en el ícono: es la cara de la app adentro.

## Detalles de videojuego

Para que la isla se vea de aventura y no de vacaciones, la app tiene dibujos chicos de videojuego, con el mismo contorno que Tuki. Cada uno va atado a un momento:

| Dibujo | Dónde va | Ejemplo |
|---|---|---|
| Cofre del tesoro | «Mis juegos» vacío, y al agregar un juego | «Tu cofre está vacío. Agregá tu primer juego.» |
| Barco | Importar, cuando llegan los juegos de otra tienda | «Llegó un barco con 12 juegos de Steam.» |
| Botella con un mensaje | Los avisos, en Ajustes | «Te avisamos antes de que un juego se vaya de tu suscripción.» |
| Mapa con una X | «¿Lo tengo?» y «Dónde comprarlo» | «Lo tenés en Steam y en Epic.» |
| Monedas | Donde haya precios: suscripciones y «Dónde comprarlo» | «Te sale 4.500 por mes.» |
| Trofeo | Al marcar un juego como Completado | «¡Completado! Uno más para la colección.» |
| Llave | La pantalla de entrada | «Entrá con Google para abrir tu cofre.» |
| Poción | «Actualizar datos» de un juego | «Listo: actualizamos los datos del juego.» |
| Cristal de guardado | El aviso de «Guardado» | «Guardado.» |
| Slime con su boomerang | La página que no existe, y el código secreto | «Te perdiste en la mazmorra. Volvé a tus juegos.» |
| Esqueleto tirado | El filtro «Abandonado», cuando está vacío | «Ningún juego abandonado. Por ahora.» |
| Fantasma | «Sin resultados», cuando los filtros no encuentran nada; y junto al slime, en la página que no existe | «No hay juegos con esta combinación de filtros.» / «Esta página es un fantasma.» |

El slime, el esqueleto y el fantasma son un guiño a Cadentia, el juego del creador de Tukiteca.

En los textos también:

- **Consejos mientras carga**, como en los juegos: «Consejo: podés traer tu biblioteca de Steam desde Importar.»
- **«Game over… por ahora»** como título de los errores, con un botón claro: «Reintentar».
- **Código secreto:** con ↑ ↑ ↓ ↓ ← → ← → B A aparece el slime y cruza la pantalla tirando el boomerang.

Reglas:

- Como mucho un dibujo por pantalla, y solo en momentos puntuales: vacío, carga, logro, importación o error.
- Nunca encima de listas con contenido, formularios ni filtros.
- Nada de turismo: ni palmeras con atardecer, ni valijas, aviones o reposeras. El barco va sin bandera de calavera (en juegos, «pirata» también es juego pirateado).
- Si el sistema pide reducir el movimiento, los dibujos quedan quietos.

Los archivos están en el grupo de recursos «Detalles».

## Pantallas

- **Sin barras de desplazamiento a la vista.** Lo que se desliza se nota porque el contenido queda cortado en el borde, como el juego que asoma a medias al final de la lista.
- **Ningún texto deja una palabra sola en el último renglón.** Los títulos se reparten parejo en sus renglones (`text-wrap: balance`) y los párrafos evitan la palabra suelta al final (`text-wrap: pretty`).
- **Las etiquetas van siempre en orden alfabético**, sin distinguir mayúsculas ni tildes: «Índice» queda junto a «Indie». Vale para el filtro, la ficha y las etiquetas a varios juegos.

## Accesibilidad

- Texto a 4.5:1 sobre su fondo en los dos temas (3:1 desde 24 px, y para bordes de controles e íconos).
- Foco visible en todo lo que se toca, con el color `focus`.
- Las animaciones se apagan si el sistema pide reducir el movimiento.
- **La prueba del idioma desconocido:** con la interfaz en un idioma que no entendés, los íconos, la forma y la posición de cada control tienen que alcanzar para adivinar qué hace. No es la prueba definitiva, pero si más o menos la pasa, va por buen camino.

## Pendiente

- **Las poses de Tuki que faltan:** «te tira un juego» (con la etapa `13-tuki`) y «en guardia» (con la etapa `12-amigos`). Se dibujan cuando se diseñen esas etapas. «Pico-cofre abierto» no va: las pantallas vacías ya tienen el cofre de Detalles.
- **Componentes de las pantallas que siguen** (la ficha, ¿Lo tengo?, Agregar, Importar, Suscripciones y Ajustes): se suman cuando se diseñen. Los de Mis juegos ya están todos.
- **La guía de diseño completa** («constitución»), que se escribe al final como documento y queda como referencia para las funciones nuevas.
