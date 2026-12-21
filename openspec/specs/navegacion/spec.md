# navegacion Specification

## Purpose

Definir cómo se mueve el usuario entre las secciones de Ludoteca en la PC y en el celu, y el estilo visual y de accesibilidad que comparten todas las pantallas.

## Requirements

### Requirement: Barra de arriba en la PC
En pantallas de 1024 px de ancho o más, el sistema SHALL mostrar arriba una barra con estos elementos:

- el logo de Tukiteca, que lleva a Mis juegos;
- las secciones Mis juegos, ¿Lo tengo?, Importar y Suscripciones, con la actual marcada;
- el buscador, salvo en «¿Lo tengo?»;
- el botón «Agregar juego»;
- un engranaje que lleva a Ajustes.

La barra SHALL quedar fija arriba al bajar por la pantalla. El buscador dice «Buscá un juego…» y, al apretar Enter, SHALL llevar a «¿Lo tengo?» con lo escrito.

#### Scenario: Encabezado en la PC
- **WHEN** el usuario abre Mis juegos en una ventana de 1440 px
- **THEN** ve arriba el logo, Mis juegos (marcada), ¿Lo tengo?, Importar, Suscripciones, el buscador, «Agregar juego» y el engranaje de Ajustes, todo en un renglón

#### Scenario: Sin Tiendas ni círculo con la inicial
- **WHEN** el usuario mira la barra de arriba en 1440 px
- **THEN** no aparecen «Tiendas» ni el círculo con la inicial

#### Scenario: Al bajar en la PC
- **WHEN** el usuario tiene 214 juegos y baja hasta el final de Mis juegos en 1440 px
- **THEN** la barra de arriba sigue a la vista y el título de la pantalla ya no

#### Scenario: Buscar desde la barra
- **WHEN** el usuario escribe «hollow» en el buscador de arriba y aprieta Enter
- **THEN** ve «¿Lo tengo?» con la búsqueda «hollow»

### Requirement: Barra inferior en el celu
En pantallas de menos de 1024 px de ancho, el sistema SHALL mostrar una barra fija abajo con las secciones Mis juegos, ¿Lo tengo?, Importar y Suscripciones, cada una con su ícono y su nombre, marcando la actual.

#### Scenario: Navegación en el celu
- **WHEN** el usuario abre la app en un celu de 390 px de ancho y toca «Importar» en la barra de abajo
- **THEN** ve Importar y la sección queda marcada en la barra

#### Scenario: Tablet
- **WHEN** el usuario abre la app en una tablet de 900 px de ancho
- **THEN** ve la barra de arriba y la de abajo del celu, no la barra de la PC

### Requirement: Barra de arriba en el celu
En pantallas de menos de 1024 px de ancho, el sistema SHALL mostrar arriba, en todas las secciones, una barra con estos elementos:

- el logo de Tukiteca, que lleva a Mis juegos;
- una lupa que lleva a «¿Lo tengo?» con el cursor en su buscador, salvo en «¿Lo tengo?», donde el buscador ya está en la pantalla;
- un «+» que lleva a «Agregar juego»;
- el engranaje de Ajustes.

La barra de arriba y la de abajo SHALL quedar fijas al bajar.

#### Scenario: Sin lupa en ¿Lo tengo?
- **WHEN** el usuario abre «¿Lo tengo?» en un celu de 390 px
- **THEN** la barra de arriba muestra el logo, el «+» y el engranaje, sin la lupa

#### Scenario: Abrir Ajustes desde el celu
- **WHEN** el usuario toca el engranaje estando en Mis juegos en el celu
- **THEN** ve la pantalla de Ajustes

#### Scenario: Buscar desde el celu
- **WHEN** el usuario toca la lupa estando en Suscripciones en el celu
- **THEN** ve «¿Lo tengo?» con el cursor en el buscador

#### Scenario: Al bajar en el celu
- **WHEN** el usuario tiene 214 juegos y baja por Mis juegos en 390 px
- **THEN** la barra de arriba y la de abajo siguen a la vista

### Requirement: Estadísticas oculta
La sección Estadísticas MUST quedar oculta en el menú hasta que exista.

#### Scenario: Estadísticas oculta
- **WHEN** el usuario mira el menú de la PC
- **THEN** no aparece la opción «Estadísticas»

### Requirement: Colores por significado
El sistema SHALL usar en toda la app el tema oscuro Selva de noche y colores con significado fijo: verde lima para lo que está en curso, lo actual y la acción principal; naranja para los avisos, y rojo para lo que borra o falla.

#### Scenario: Color de un estado terminado
- **WHEN** se muestra Hollow Knight en «Completado»
- **THEN** su etiqueta de estado se ve celeste

#### Scenario: Aviso sin conexión
- **WHEN** el usuario abre Mis juegos sin conexión
- **THEN** la franja «Sin conexión» se ve en naranja

### Requirement: Zonas táctiles mínimas
En pantallas de menos de 1024 px, todo botón, link o control que se pueda tocar SHALL tener una zona táctil de al menos 44 × 44 px. En la PC, SHALL medir al menos 36 px de alto.

#### Scenario: Botón chico
- **WHEN** se mide cualquier botón de una pantalla en un celu de 390 px
- **THEN** su zona táctil mide al menos 44 × 44 px

#### Scenario: Secciones de la PC
- **WHEN** se miden las secciones de la barra de arriba en 1440 px
- **THEN** cada una mide al menos 36 px de alto

### Requirement: Uso desde 360 px
Todas las pantallas SHALL poder usarse desde 360 px de ancho sin desplazamiento horizontal.

#### Scenario: Pantalla angosta
- **WHEN** el usuario abre cualquier pantalla en 360 px de ancho
- **THEN** no aparece desplazamiento horizontal y todo el contenido es alcanzable

### Requirement: Navegación con teclado
Todo lo que se puede accionar SHALL ser un botón o un link, alcanzable con el teclado y con el foco visible.

#### Scenario: Recorrido con tabulador
- **WHEN** el usuario recorre una pantalla con la tecla Tab
- **THEN** cada control recibe el foco en orden y el foco se ve

### Requirement: Textos en el idioma elegido
Todos los textos de la interfaz SHALL estar en el idioma elegido. En español, SHALL usar el rioplatense, con voseo.

#### Scenario: Llamado a la acción
- **WHEN** la app está en español e invita a cargar un juego
- **THEN** usa formas como «Agregá» o «Cargalo», no «Agrega» ni «Añade»

#### Scenario: Llamado a la acción en inglés
- **WHEN** la app está en inglés e invita a cargar un juego
- **THEN** usa el mismo mensaje en inglés, por ejemplo «Add a game»

### Requirement: Ayuda de los términos propios
Junto a los términos propios de Ludoteca, donde se eligen o se activan (formularios, ficha y filtros), el sistema SHALL mostrar un botón «?» que abre una explicación breve. Los términos son: Oculto, Año de lanzamiento, Duración, Familia, Otro, A mano, Ya no lo tengo y Sin fin. El «?» va pegado al término que explica, sin romper la fila de botones o campos donde está. La explicación se cierra tocando afuera, con Escape o tocando otra vez el «?».

#### Scenario: Ayuda de «Sin interés»
- **WHEN** el usuario toca el «?» junto a «Ocultar» o a la marca «Oculto»
- **THEN** ve «Lo tenés pero no pensás jugarlo: no aparece en la biblioteca ni en los conteos, pero «¿Lo tengo?» sabe que es tuyo. Lo ves con «Mostrar ocultos».»

#### Scenario: Ayuda del año de lanzamiento
- **WHEN** el usuario toca el «?» junto a «Año de lanzamiento»
- **THEN** ve «El año en que salió el juego, no el año en que lo conseguiste.»

#### Scenario: Ayuda de la duración
- **WHEN** el usuario toca el «?» junto a «Duración (h)» en un formulario o junto a «Duración» en la ficha
- **THEN** ve «Cuánto se tarda en promedio en terminarlo, según IGDB o lo que cargues vos. No son tus horas jugadas.»

#### Scenario: Ayuda de «Familia»
- **WHEN** el usuario toca el «?» junto al tipo «Familia»
- **THEN** ve «Te lo presta alguien de tu familia de Steam: lo podés jugar, pero no es tuyo.»

#### Scenario: Ayuda de «Otro»
- **WHEN** el usuario toca el «?» junto al tipo «Otro»
- **THEN** ve «Para lo que no entra en los demás tipos, como un regalo. Cuenta como tuyo.»

#### Scenario: Ayuda de «A mano»
- **WHEN** el usuario toca el «?» junto a la marca «A MANO» en la ficha
- **THEN** ve «Lo cargaste vos porque no estaba en IGDB. Solo lo ves vos, y podés vincularlo con IGDB cuando quieras.»

#### Scenario: Ayuda de «Ya no lo tengo»
- **WHEN** el usuario toca el «?» junto a «Ya no lo tengo»
- **THEN** ve «Ya no tenés esta copia, por ejemplo porque la vendiste o terminó la suscripción. El juego conserva su estado, su puntaje y sus horas.»

#### Scenario: Ayuda de «Sin fin»
- **WHEN** el usuario toca el «?» junto a «Sin fin»
- **THEN** ve «Un juego que no se termina, como un multijugador: no tiene duración estimada y, cuando lo dejás, queda «Jugado».»

#### Scenario: Cerrar la ayuda
- **WHEN** la explicación está abierta y el usuario aprieta Escape
- **THEN** la explicación se cierra y el foco vuelve al «?»

### Requirement: Aviso cuando los datos no cargan
Si una pantalla no puede traer sus datos o guardar un cambio porque la base de datos no responde, el sistema SHALL dejar de esperar en menos de 15 segundos y avisarlo con la opción de reintentar, en lugar de quedarse cargando. Si no se pudo traer la pantalla, se ve, entre las barras de la app, «Game over… por ahora», «No pudimos cargar tus datos. Probá de nuevo.» y el botón «Reintentar».

#### Scenario: Base que no responde al abrir la Biblioteca
- **WHEN** el usuario abre Mis juegos y la base de datos no responde
- **THEN** en menos de 15 segundos ve «Game over… por ahora», «No pudimos cargar tus datos. Probá de nuevo.» y el botón «Reintentar», con las barras de la app a la vista

#### Scenario: Reintentar
- **WHEN** la base de datos vuelve a responder y el usuario toca «Reintentar»
- **THEN** ve Mis juegos con sus juegos

#### Scenario: Cambio que no se guarda
- **WHEN** el usuario oculta Hades y la base de datos no responde
- **THEN** en menos de 15 segundos ve «No pudimos guardar el cambio. Probá de nuevo.» y Hades queda como estaba

#### Scenario: Las demás pantallas siguen andando
- **WHEN** un pedido a la base quedó sin respuesta y el usuario abre después la ficha de otro juego con la base ya respondiendo
- **THEN** la ficha carga normalmente, sin esperar a que termine el pedido trabado

### Requirement: Siempre oscura hasta el tema claro
Hasta que exista el tema claro, la app MUST verse oscura, también con el sistema en modo claro.

#### Scenario: Sistema en modo claro
- **WHEN** el celu del usuario está en modo claro y abre la app
- **THEN** la ve con el fondo oscuro de Selva de noche

### Requirement: Ventanas medianas
De 1024 a 1279 px de ancho, la barra de arriba SHALL entrar en un solo renglón. Para eso, el buscador SHALL mostrarse como una lupa, que lleva a «¿Lo tengo?» con el cursor en su buscador (y que, como el buscador, no aparece en «¿Lo tengo?»), y «Agregar juego» solo con el «+». Los dos SHALL conservar su nombre para el lector de pantalla.

#### Scenario: Ventana de 1100 px
- **WHEN** el usuario abre Mis juegos en una ventana de 1100 px
- **THEN** la barra de arriba ocupa un solo renglón, con la lupa y el «+» en lugar del buscador y de «Agregar juego»

#### Scenario: La lupa en una ventana mediana
- **WHEN** el usuario toca la lupa en una ventana de 1100 px
- **THEN** ve «¿Lo tengo?» con el cursor en el buscador

### Requirement: Mis juegos
La sección que se llamaba Biblioteca SHALL llamarse «Mis juegos» en estos lugares:

- las barras;
- el título de su pantalla;
- los links que vuelven a ella, como «Volver a Mis juegos».

En los demás textos, «tu biblioteca» sigue nombrando la colección del usuario, por ejemplo en «Quitar de la biblioteca».

#### Scenario: Título de la sección
- **WHEN** el usuario toca «Mis juegos» en la barra
- **THEN** ve la pantalla con el título «Mis juegos»

#### Scenario: Volver desde una ficha
- **WHEN** el usuario abre la ficha de Hades
- **THEN** el link para volver dice «Volver a Mis juegos»

### Requirement: Ajustes marcado
Mientras el usuario está en Ajustes o en una de sus opciones, el engranaje SHALL verse marcado y ninguna sección de la barra.

#### Scenario: En Tiendas
- **WHEN** el usuario abre Tiendas desde Ajustes
- **THEN** el engranaje se ve marcado y ninguna sección de la barra

### Requirement: Tiendas en Ajustes
Tiendas SHALL dejar la navegación y ofrecerse como la opción «Tiendas» del menú de Ajustes, en el lugar de Importar. La dirección de la pantalla de Tiendas SHALL seguir andando.

#### Scenario: Llegar a Tiendas
- **WHEN** el usuario abre Ajustes y toca «Tiendas»
- **THEN** ve la pantalla de Tiendas

#### Scenario: Menú de Ajustes
- **WHEN** el usuario abre Ajustes
- **THEN** el menú ofrece «Estados y motivos», «Avisos», «Cuenta» y «Tiendas», sin «Importar»

### Requirement: Nombre e ícono de Tukiteca
La app SHALL llamarse Tukiteca, con el ícono del cofre, en estos lugares:

- la pestaña del navegador;
- el logo de las barras;
- cada texto que nombra a la app.

#### Scenario: Pestaña del navegador
- **WHEN** el usuario abre Mis juegos
- **THEN** la pestaña del navegador dice «Tukiteca» y muestra el ícono del cofre

#### Scenario: Logo
- **WHEN** el usuario mira la barra de arriba
- **THEN** ve el ícono del cofre y el nombre «Tukiteca»

#### Scenario: Texto que nombra a la app
- **WHEN** el usuario abre Ajustes en un navegador que no permite instalar la app
- **THEN** ve «Tukiteca se instala desde Chrome o Edge, en Android y en la PC, y desde Safari en iPhone. Si ya la instalaste, abrila desde su ícono.»

### Requirement: Letras del diseño
Los títulos SHALL verse en Bricolage Grotesque y el resto del texto en Inter. Los números, como las horas y los puntajes, SHALL verse en JetBrains Mono.

#### Scenario: Título de una pantalla
- **WHEN** el usuario abre Suscripciones
- **THEN** el título «Suscripciones» se ve en Bricolage Grotesque

### Requirement: Sin barras de desplazamiento a la vista
Ninguna pantalla SHALL mostrar barras de desplazamiento: ni la de la página, ni las de una lista, una ventana o una hoja. Lo que se desliza SHALL seguir deslizándose con la rueda del mouse, el dedo y el teclado.

#### Scenario: Mis juegos con muchos juegos
- **WHEN** el usuario tiene 214 juegos y abre Mis juegos en 1440 px
- **THEN** no ve ninguna barra de desplazamiento y baja con la rueda del mouse

### Requirement: Títulos sin palabra suelta
Los títulos SHALL repartir sus renglones parejo, y los párrafos MUST NOT dejar una palabra sola en el último renglón.

#### Scenario: Título en dos renglones
- **WHEN** se muestra en 390 px la pantalla que no existe
- **THEN** su título se lee en dos renglones parejos, «No encontramos» y «esa pantalla»

### Requirement: Campos de 16 px en el celu
En pantallas de menos de 1024 px, el texto de los campos SHALL medir al menos 16 px, para que el iPhone no agrande la pantalla al tocarlos.

#### Scenario: Buscador del celu
- **WHEN** el usuario toca el buscador de «¿Lo tengo?» en 390 px
- **THEN** el texto del campo mide 16 px

### Requirement: Pantalla que no existe
Una dirección que no existe SHALL mostrar, sin las barras de la app:

- el logo de Tukiteca, que lleva a Mis juegos;
- el slime y el fantasma;
- «No encontramos esa pantalla»;
- «Puede que el link esté mal o que la pantalla ya no exista.»;
- el botón «Volver a Mis juegos».

#### Scenario: Dirección que no existe
- **WHEN** el usuario abre una dirección de la app que no existe
- **THEN** ve el slime y el fantasma, «No encontramos esa pantalla», «Puede que el link esté mal o que la pantalla ya no exista.» y «Volver a Mis juegos», sin las barras

#### Scenario: Volver a Mis juegos
- **WHEN** el usuario toca «Volver a Mis juegos» en la pantalla que no existe
- **THEN** ve Mis juegos
