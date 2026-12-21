# Tukiteca: guía de diseño

18 de diciembre de 2026. Copia de la guía hecha en claude.ai; si cambia allá, se vuelve a copiar entera.

## Para qué sirve

Esta guía junta las decisiones de diseño de Tukiteca hasta la pantalla Mis juegos (etapa 10), para que cada función nueva se vea y se comporte igual sin volver a discutirlas.

- **Los valores exactos y los componentes** están en el sistema de diseño, en [`sistema/`](sistema/README.md): colores, tipografías, espacios y los 18 componentes, con su guía y una vista previa en los dos temas.
- **Las pantallas dibujadas**, con sus casos extremos, están en [`pantallas/`](pantallas/); el índice está en [`LEEME.md`](LEEME.md).
- **Tuki, el ícono y los detalles de videojuego** están en [`assets/`](assets/).

Antes de diseñar una pantalla nueva, leé Color, Reglas de pantalla y Patrones. Al terminarla, pasá el checklist del final. Si algo de acá choca con una especificación, se charla y se corrige uno de los dos.

## Esencia

Tukiteca guarda la colección de juegos de una persona: lo que tiene, dónde lo tiene y qué le pareció. La usa alguien que juega mucho y quiere su colección ordenada sin trabajo de más, sobre todo desde el celu.

Tiene que sentirse así:

- **Cercana.** Quien entra está en su propia isla: guarda los juegos que quiera, como quiera, y dice lo que piensa con libertad. La app no juzga ni reta.
- **Clara.** Se entiende a simple vista. «Clara» quiere decir fácil de entender, no luminosa.
- **Viva.** Una isla selvática que tiene vida y respira, no una isla desierta.

Y una regla para las tres: **juguetona, pero nunca infantil.** Tuki y la selva dan calidez; las pantallas de trabajo (listas, formularios, filtros) quedan limpias y fáciles de leer.

## Nombres y voz

Tres nombres propios, que no se traducen. Lo que se toca lleva nombre claro; lo que tiene identidad lleva nombre propio: en la navegación dice «Mis juegos», no «Lilarka».

| Nombre | Qué es | Dónde aparece |
| --- | --- | --- |
| Tukiteca | La app | El logo, la pantalla de entrada, «Acerca de» |
| Tuki | El tucán que ayuda | Solo en sus momentos (ver Tuki) |
| Lilarka | La colección de cada persona | El encabezado de Mis juegos («TU LILARKA»), compartir y el resumen del año. Nunca en un botón |

Cómo se escribe:

- **Español rioplatense con voseo** («Agregá», «¿Lo tengo?») y un inglés natural, no traducido palabra por palabra.
- **La app habla en plural y sin festejos:** «No pudimos guardar el juego. Revisá tu conexión y probá de nuevo.» Tuki habla en primera persona solo en sus momentos y siempre con su dibujo al lado, y nunca te reta por no jugar.
- **Cada sección es una pregunta corta** («¿Dónde lo tenés?») **y cada botón, un verbo con su objeto** («Agregar juego», «Quitar 2 juegos»). Nada depende de leer un párrafo.
- **Los números van escritos:** «Ver 7 juegos», «2 juegos pasaron a «Completado».», «y 47 más». Las horas con punto de miles: «1.024 h».
- **Los avisos dicen qué pasó, en pasado.** Las confirmaciones preguntan y dicen qué se pierde: «No se puede deshacer.»
- **El texto de ayuda de un campo termina con «…»:** «Buscá un juego…», «Filtrar por título…».

## Temas y color

El verde lima es el color de Tukiteca: identifica a la app y marca lo actual. Los demás colores son de los estados y pesan todos lo mismo.

| Tema | Cuándo | Fondo | Botón principal | Texto verde |
| --- | --- | --- | --- | --- |
| Selva de noche | Por defecto, o con el sistema en modo oscuro | `#0f1213`, gris casi negro con un toque de verde | Lima `#c8f25a` con texto oscuro | Lima `#c8f25a` |
| Selva de día | Con el sistema en modo claro | `#f2f5f1`, gris verdoso como niebla, con tarjetas blancas | Lima `#c8f25a` con texto oscuro | Oliva `#3f6e0c` |

Los colores de los estados salen de Tuki: el verde de la selva, el naranja del pico, el celeste del ojo y el rojo y el lila de la panza.

| Grupo | Estados de fábrica | Color | Estados propios |
| --- | --- | --- | --- |
| En curso | Jugando, En pausa | Lima y un verde más hondo | Lima |
| Sin empezar | Quiero jugarlo, Backlog | Naranja y gris | Gris |
| Terminado | Completado, Jugado | Celeste | Celeste |
| Dejado | Abandonado, Lo probé | Rojo y lila | Rojo |

Reglas:

- **Cada color cumple el mismo papel en los dos temas:** solo cambia su valor, para que se lea bien sobre cada fondo.
- **El verde es la acción principal y «En curso», nada más.** Ni «guardado» ni lo elegido van en verde.
- **Todo lo que se puede elegir lleva el mismo fondo** (`track`): el grupo de estados, los filtros, los chips, el orden y los botones de acción.
- **Lo elegido se resalta igual en toda la app** (`selected`): blanco con una sombra suave en la selva de día, blanco en la de noche. Nunca negro.
- **En la selva de día hay un solo blanco:** tarjetas, ventanas y lo elegido, sobre el fondo niebla.
- **El color nunca es lo único que dice algo:** cada estado lleva su nombre escrito.
- Sin degradés, brillos ni sombras de colores. Las tarjetas se separan con borde; solo lo que flota lleva sombra.

## Tipografía

Tres familias de Google Fonts: Bricolage Grotesque para los títulos, Inter para todo lo demás y JetBrains Mono para los números y los rótulos. Nunca más de tres tamaños en una misma tarjeta.

| Estilo | Familia | Tamaño / interlineado | Para qué |
| --- | --- | --- | --- |
| `display` | Bricolage, 700 | 56 / 60 px | El título grande de una ficha o de la presentación. Uno por pantalla |
| `page-title` | Bricolage, 700 | 40 / 44 px (32 en el celu) | El título de cada pantalla: «Mis juegos» |
| `section-title` | Bricolage, 700 | 22 / 28 px | Títulos de sección, de ventanas y de hojas |
| `body` | Inter, 400 | 15 / 22 px | Texto común |
| `body-strong` | Inter, 600 | 15 / 22 px | El título de un juego en tarjetas y filas |
| `control` | Inter, 600 | 14 / 20 px | Botones, filtros y pestañas |
| `small` | Inter, 400 | 13 / 18 px | Datos secundarios: fechas, aclaraciones |
| `badge` | Inter, 600 | 12 / 16 px | Etiquetas de estado |
| `label` | JetBrains Mono, 500 | 11 / 14 px, en mayúsculas | Rótulos encima de un bloque: «DÓNDE VA». Nunca en un botón |
| `number` | JetBrains Mono, 500 | 14 / 18 px | Horas, puntajes, precios y contadores |

En el celu, el texto de los campos va en 16 px: con menos, el iPhone hace zoom al tocar el campo.

## Espacio, forma y reglas de pantalla

Todo se mide en pasos de 4 px y nada se desliza para el costado ni muestra barras de desplazamiento.

| Medida | Valor | Dónde |
| --- | --- | --- |
| Espacios | 4, 8, 12, 16, 24, 32, 48 y 64 px | Tarjetas de la grilla a 24 px de ancho y 32 de alto; secciones a 32 px |
| Radios | 8 (`radius-sm`), 12 (`radius-md`), 20 (`radius-lg`) y píldora | Botones y campos; tarjetas, portadas y menús; ventanas y hojas; chips y etiquetas |
| Alto de lo que se toca | 44 px como mínimo en el celu | En las barras de PC, 36 px alcanza |
| Campos | 44 px; 40 px dentro de una barra de PC | El buscador de arriba, los campos del celu y de las ventanas |
| Ancho del contenido | 1360 px como máximo, con 40 px a los costados | PC |
| Portadas | Siempre 3:4 | Grilla, filas, sugerencias y ventanas |

Cómo se arma una pantalla:

- **PC:** arriba, la barra con el logo, las cuatro secciones, el buscador, «Agregar juego» y Ajustes. Debajo, el título de la pantalla y la barra de filtros. Al bajar, el título se va y las dos barras quedan fijas.
- **Celu:** arriba, el logo, la lupa, el «+» y Ajustes; abajo, las cuatro secciones. Al bajar, el título se va y la fila de Filtros, orden y Seleccionar queda fija.
- **Una sola acción principal (lima) por pantalla.**
- **Sin barras de desplazamiento a la vista.** Lo que se desliza se nota porque queda cortado en el borde, como el juego que asoma a medias al final de la lista.
- **Una fila de chips o botones nunca se desliza para el costado:** en PC, lo que no entra va a un «Más …» con el contador; en el celu, baja de renglón.
- **Nada salta de renglón dentro de una tarjeta o una fila:** se corta con «…» y el nombre completo queda en el `title`.
- **Ningún texto deja una palabra sola en el último renglón:** los títulos se reparten parejo (`text-wrap: balance`) y los párrafos evitan la palabra suelta (`text-wrap: pretty`).
- **Las etiquetas van siempre en orden alfabético**, sin distinguir mayúsculas ni tildes: «Índice» queda junto a «Indie».
- **Se dibujan los casos extremos**, no solo el normal: muchos elementos, nombres largos, mil horas, vacío, carga y sin conexión.

## Tuki

Tuki es un tucán toco de caricatura con contorno oscuro y borde de calcomanía crema: la cabeza y el pico son lo más grande, el cuerpo es corto y se inclina hacia atrás. **Nunca un cuerpo ovalado y derecho**, que lo vuelve un pingüino, ni una línea debajo del ojo, que lo hace ver viejo.

- **Colores, iguales en los dos temas:** cuerpo azul casi negro, cara y pecho crema con un borde ondulado amarillo, ojo celeste, pico naranja con la punta negra, y una franja roja y una lila debajo de la panza.
- **Habla en primera persona solo en sus momentos**, en una burbuja al lado de su dibujo.
- **No aparece** en listas, formularios, filtros ni barras, ni como decoración de fondo.

| Pose | Dónde va | Ejemplo |
| --- | --- | --- |
| De siempre | La base de las demás, para cuando ningún gesto corresponde | — |
| Contento, con el pico abierto | El saludo y las pantallas vacías: el «¡Hola!» lo dice la burbuja, no un ala levantada | «¡Hola! Soy Tuki. Vamos a llenar tu cofre.» |
| Con los ojos cerrados | Sin lugar fijo todavía | — |
| Dormido, hecho una bolita | La carga, al lado del consejo | «Consejo: podés traer tu biblioteca de Steam desde Importar.» |
| Festejo, con papelitos de los cinco colores | Los logros grandes: el primer juego, la primera importación terminada, cada juego al 100%. Se confirma al dibujar esas pantallas | «¡Tuki! Primer juego en tu cofre.» |

Los dibujos están en [`assets/tuki/`](assets/tuki/). Faltan «te tira un juego» (etapa 13, el asistente) y «en guardia» (etapa 12, amigos), que se dibujan con esas etapas.

## Ícono y detalles de videojuego

El ícono es un cofre del tesoro abierto sobre el verde lima, del que salen tres juegos en abanico: celeste, rojo y lila. Va igual en los dos temas, sin cambiarle colores ni orden, y sin Tuki: Tuki es la cara de la app adentro.

Para que la isla se vea de aventura y no de vacaciones, la app tiene doce dibujos chicos de videojuego, con el mismo contorno que Tuki. Cada uno va atado a un momento:

| Dibujo | Dónde va |
| --- | --- |
| Cofre del tesoro | Mis juegos vacío, y al agregar un juego |
| Barco | Importar, cuando llegan juegos de otra tienda |
| Botella con un mensaje | Los avisos, en Ajustes |
| Mapa con una X | ¿Lo tengo? y «Dónde comprarlo» |
| Monedas | Donde haya precios: suscripciones y «Dónde comprarlo» |
| Trofeo | Al marcar un juego como Completado |
| Llave | La pantalla de entrada |
| Poción | «Actualizar datos» de un juego |
| Cristal de guardado | El aviso de «Guardado» |
| Slime con su boomerang | La página que no existe y el código secreto (↑ ↑ ↓ ↓ ← → ← → B A) |
| Esqueleto tirado | El filtro «Abandonado» vacío |
| Fantasma | «Sin resultados», y junto al slime en la página que no existe |

El slime, el esqueleto y el fantasma son un guiño a Cadentia. Reglas:

- **Un dibujo por pantalla como mucho**, y solo en momentos puntuales: vacío, carga, logro, importación o error.
- **Nunca encima de listas con contenido, formularios ni filtros.**
- **Nada de turismo:** ni palmeras con atardecer, valijas o reposeras. El barco va sin bandera de calavera.
- **En los textos también:** consejos mientras carga, y «Game over… por ahora» como título de los errores, con «Reintentar».
- Si el sistema pide reducir el movimiento, los dibujos quedan quietos.

## Componentes

Las pantallas se arman con los 18 componentes del [sistema de diseño](sistema/README.md), que salen de Mis juegos. Si una pantalla nueva necesita uno que no está, se agrega ahí primero.

| Componente | Para qué | La regla que no se rompe |
| --- | --- | --- |
| Botón (`Button`) | Principal, secundario, de acción, de peligro, de texto e ícono | Uno principal por pantalla; lo que borra abre una confirmación |
| Etiqueta de estado (`StatusBadge`) | El estado de un juego | Siempre con el nombre escrito; «· 100%» va adentro |
| Grupo de opciones (`SegmentedControl`) | Los grupos de estados; Agregar · Quitar | Siempre hay una elegida; hasta cinco, sin deslizar |
| Chip (`Chip`) | Filtros con menú y opciones que se prenden | Un filtro activo dice qué filtra: «Tienda: Steam», «Tienda · 3» |
| Casilla (`Checkbox`) | Elegir juegos, tiendas, etiquetas | La tilde solo dice «lo elegiste»; la información va escrita al lado |
| Radio (`Radio`) | Una opción de una lista: el orden, los ocultos | Elegir otra cambia en el momento, sin «Aplicar» |
| Portada (`GameCover`) | La imagen o las iniciales sobre uno de seis tonos | Mismo tono para el mismo juego; sin texto encima salvo el puntaje |
| Tarjeta (`GameCard`) | Un juego en la grilla de PC | Tres renglones fijos; nada salta de renglón |
| Fila (`GameRow`) | Un juego en la lista del celu | Deslizar nunca selecciona |
| Marca (`Mark`) | «A MANO», «OCULTO», «TUYO» | Sin color |
| Campo de texto (`TextField`) | El buscador, «Filtrar por título…», «Etiqueta nueva…» | Siempre con etiqueta; 16 px en el celu |
| Ventana (`Dialog`) | Confirmar o ver una lista | Al abrir, el foco va al botón más seguro |
| Hoja (`Sheet`) | Filtros, orden, estados y listas en el celu | Se cierra con la «×», el velo, la manija o volver |
| Menú (`Menu`) | La ventanita de un filtro o una acción en PC | Con más de 8 opciones lleva buscador |
| Aviso después de una acción (`Toast`) | Qué pasó, con «Deshacer» | Uno por vez; se va a los 6 segundos |
| Aviso fijo (`Notice`) | Juegos repetidos, sin conexión | Uno por pantalla, arriba del contenido |
| Pantalla vacía (`EmptyState`) | Sin juegos o sin resultados | Un dibujo, una frase, qué hacer |
| Carga (`Skeleton`) | Mientras llegan los datos | Bloques con la forma real y un consejo |

## Patrones

Cómo se comportan las cosas que se repiten en varias pantallas.

### Seleccionar varios juegos

Se entra con el botón Seleccionar o manteniendo apretado un juego. Lo que se puede deshacer se aplica en el momento y muestra «Deshacer»; lo que borra pide confirmación.

![Lo que se puede deshacer se aplica en el momento; quitar pide confirmación](guia-seleccion.png)

- **Mantener apretado:** cuenta después de medio segundo sin mover el dedo; si el dedo se mueve más de 10 px, o se apoya un segundo dedo, se cancela. En Android vibra. Hay que bloquear el menú de «guardar imagen» de las portadas.
- **Las acciones:** Cambiar estado, Etiquetas, Ocultar y Quitar de la biblioteca. En PC van en la segunda fila de la barra, con «Elegir los 16»; en el celu, en una barra que reemplaza a la de abajo («Estado», «Etiquetas», «Ocultar», «Quitar»).
- **Si todos los elegidos están ocultos**, «Ocultar» pasa a ser «Volver a mostrar».
- **Quitar** confirma con la cantidad y los nombres (hasta 4; con más, los primeros 3 y «y 47 más»), y sugiere ocultar si solo los querés sacar de la lista. La sincronización de Steam no vuelve a sumar lo que quitaste.
- **Etiquetas a varios** tiene dos modos, Agregar y Quitar. La casilla es solo tu elección; cuántos la tienen va escrito a la derecha («en los 2», «en 1 de 2», «en ninguno»).

### Filtros y estados

- **En PC,** el grupo de estados (Todos, En curso, Sin empezar, Terminado, Dejado) va arriba y los filtros con menú debajo. Al elegir un grupo, aparecen sus estados como chips en un renglón; lo que no entra va a «Más estados».
- **Se pueden combinar estados de distintos grupos.** Con «Lo probé» elegido, abrir En curso solo muestra sus estados; al elegir «En pausa» se ven los dos. Los de otros grupos quedan en el mismo renglón, después de «También», y se sacan con su «×».
- **En el celu,** todo va en la hoja de Filtros, que termina con «Ver 7 juegos».
- **Dónde lo tenés:** «Steam» o «2 copias» abren, al pasar el mouse o tocar, una ventanita con cada tienda y cómo lo tenés. El carrito y la «i» funcionan igual.
- **Un estado o una tienda sin juegos no aparece** como opción.
- **Cuando hay filtros,** aparece «Limpiar filtros». No se muestra «1 de 16 juegos».
- **Ocultos**, en Más filtros: No mostrar, Mostrar ocultos o Solo ocultos. Con «Mostrar ocultos» los contadores de los grupos los suman; el resumen de arriba no.

### Buscar

- **El buscador de arriba sugiere hasta 4 juegos desde la segunda letra:** primero los de tu biblioteca (hasta 3) y siempre al menos 1 de IGDB, sin repetir los que ya tenés. Abajo, «Ver todo «hol» en ¿Lo tengo?».
- **En el celu,** la lupa abre una pantalla propia; las sugerencias entran arriba del teclado.

### Avisos

- **Después de una acción reversible:** un `Toast` con qué pasó y «Deshacer». Deshacer un cambio de estado también borra lo que ese cambio anotó en el diario.
- **Juegos repetidos:** un aviso fijo arriba de la grilla («2 juegos están dos veces en tu biblioteca»; en el celu, «2 juegos repetidos»). «Ver cuáles» abre una ventana en PC y una hoja en el celu, con «No avisar más» por juego y «No avisar por ninguno».

### Carga, vacío y sin resultados

- **Carga:** las barras se ven desde el principio; la grilla muestra bloques con su forma y un consejo arriba.
- **Sin juegos:** el cofre, «Tu cofre está vacío», con «Agregar juego» e «Importar tu biblioteca».
- **Sin resultados:** el fantasma, «No hay juegos con esta combinación de filtros.» y «Limpiar filtros».

### Sin conexión

La app queda en solo lectura: una franja fija arriba dice desde cuándo son los datos («Sin conexión · Datos de hace 2 h. Para guardar cambios necesitás conexión.») y lo que guarda se deshabilita, como Seleccionar.

## Accesibilidad

Todo tiene que poder usarse con teclado, con lector de pantalla y con el dedo, en los dos temas.

- **Contraste:** el texto mide al menos 4,5:1 contra su fondo, y los bordes de campos, casillas y radios al menos 3:1 (`field-border`). Los colores de los estados se miden en los dos temas.
- **Foco visible:** un anillo de 2 px con el color `focus` (lima de noche, oliva de día) en todo lo que se toca. Nunca se saca el anillo sin poner otro.
- **El foco va adonde tiene que ir:** al abrir una ventana o una hoja, al botón más seguro; al cerrarla, vuelve a lo que la abrió. Con la ventana abierta, el foco no se escapa.
- **Lo que se prende y se apaga dice su estado:** `aria-pressed` en los chips que se prenden, `aria-checked` en casillas y radios, `aria-current` en la sección de la navegación.
- **Zonas de toque de 44 px** en el celu, aunque el dibujo sea más chico.
- **Los íconos solos llevan nombre** («Buscar», «Ajustes») para el lector de pantalla.
- **Los campos del celu van en 16 px**, para que el iPhone no haga zoom.
- **Los avisos se leen solos:** el `Toast` y los avisos fijos están en una región que el lector anuncia, sin robar el foco.
- **Con «reducir movimiento»** no hay animaciones: Tuki y los dibujos quedan quietos, y las hojas aparecen sin deslizarse.
- **La prueba del idioma desconocido:** si con la app en un idioma que no leés podés hacer lo básico (agregar un juego, cambiarle el estado, buscarlo), la pantalla está bien.

## Checklist antes de dar una pantalla por terminada

Se recorre con cada pantalla nueva, en PC y en el celu, y en los dos temas.

- [ ] Hay una sola acción principal en lima.
- [ ] El verde solo marca la acción principal, «En curso» o lo actual.
- [ ] Lo elegible usa `track` y lo elegido usa `selected`, igual que en Mis juegos.
- [ ] Cada botón es un verbo con su objeto, y cada número va escrito.
- [ ] No hay barras de desplazamiento a la vista ni filas que se deslicen para el costado.
- [ ] Ningún texto deja una palabra sola en el último renglón, y nada salta de renglón en tarjetas y filas.
- [ ] Las etiquetas están en orden alfabético.
- [ ] Están dibujados los casos extremos: muchos elementos, nombres largos, vacío, carga, sin resultados y sin conexión.
- [ ] Lo que borra pide confirmación; lo demás se aplica y ofrece «Deshacer».
- [ ] Tuki o un dibujo aparecen solo en su momento, y como mucho uno por pantalla.
- [ ] El contraste, el foco, los nombres de los íconos y las zonas de toque cumplen lo de Accesibilidad.
- [ ] Todo lo que usa la pantalla existe en el sistema de diseño; si falta algo, se agrega ahí primero.

## Pendiente

Lo que falta diseñar, y las decisiones de las pantallas que todavía no están en las especificaciones.

### Falta diseñar

- **Las pantallas de 10c y 10d:** la ficha de un juego, ¿Lo tengo?, Agregar, Importar, Suscripciones y Ajustes, con los componentes nuevos que pidan.
- **Dos poses de Tuki:** «te tira un juego» (etapa 13) y «en guardia» (etapa 12).
- **Dónde va el festejo:** se confirma al dibujar el primer juego, la primera importación y el 100%.
- **Actualizar la copia de los tokens** que usa el lienzo de pantallas, que es anterior a los últimos agregados.

### Para llevar a las especificaciones (10b)

- Pasar varios juegos a «Abandonado» de una vez no pide el motivo.
- «Deshacer» un cambio de estado también borra lo que ese cambio anotó en el diario.
- Las etiquetas van en orden alfabético en toda la app, sin distinguir mayúsculas ni tildes.
- Los estados propios de «Sin empezar» van en gris, y los de «Dejado» en rojo.
- Quitar varios: confirmación con la cantidad y los nombres (hasta 4; con más, 3 y «y N más»), y la sincronización de Steam no vuelve a sumarlos.
- Mantener apretado: medio segundo sin mover el dedo; se cancela si el dedo se mueve más de 10 px o se apoya otro; vibra en Android; sin el menú de «guardar imagen».
- Sugerencias del buscador: hasta 4 desde la segunda letra, primero de la biblioteca (hasta 3), siempre al menos 1 de IGDB, sin repetir los que ya tenés.
- Un filtro activo dice qué filtra («Tienda: Steam», «Tienda · 3»), y no se muestra «1 de 16 juegos».
- Un estado o una tienda sin juegos no aparece como opción de filtro.
