## RENAMED Requirements

- FROM: `### Requirement: Menú en pantallas anchas`
- TO: `### Requirement: Barra de arriba en la PC`

- FROM: `### Requirement: Acceso a Ajustes en el celu`
- TO: `### Requirement: Barra de arriba en el celu`

## MODIFIED Requirements

### Requirement: Barra de arriba en la PC
En pantallas de 1024 px de ancho o más, el sistema SHALL mostrar arriba una barra con estos elementos:

- el logo de Tukiteca, que lleva a Mis juegos;
- las secciones Mis juegos, ¿Lo tengo?, Importar y Suscripciones, con la actual marcada;
- el buscador;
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
- una lupa que lleva a «¿Lo tengo?» con el cursor en su buscador;
- un «+» que lleva a «Agregar juego»;
- el engranaje de Ajustes.

La barra de arriba y la de abajo SHALL quedar fijas al bajar.

#### Scenario: Abrir Ajustes desde el celu
- **WHEN** el usuario toca el engranaje estando en Mis juegos en el celu
- **THEN** ve la pantalla de Ajustes

#### Scenario: Buscar desde el celu
- **WHEN** el usuario toca la lupa estando en Suscripciones en el celu
- **THEN** ve «¿Lo tengo?» con el cursor en el buscador

#### Scenario: Al bajar en el celu
- **WHEN** el usuario tiene 214 juegos y baja por Mis juegos en 390 px
- **THEN** la barra de arriba y la de abajo siguen a la vista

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

## ADDED Requirements

### Requirement: Colores de los estados
Cada estado de fábrica SHALL tener su color, y cada estado propio, el de su grupo: lima, gris, celeste o rojo.

| Estado | Color |
|---|---|
| Jugando | Verde lima |
| En pausa | Un verde más hondo |
| Quiero jugarlo | Naranja |
| Backlog | Gris |
| Completado y Jugado | Celeste |
| Abandonado | Rojo |
| Lo probé | Lila |

#### Scenario: Los dos estados de Dejado
- **WHEN** se muestran Cyberpunk 2077 en «Abandonado» y Spiritfarer en «Lo probé»
- **THEN** la etiqueta de Cyberpunk 2077 se ve roja y la de Spiritfarer, lila

#### Scenario: Estado propio de Sin empezar
- **WHEN** el usuario creó el estado «Para el verano» en el grupo Sin empezar y le puso ese estado a Outer Wilds
- **THEN** la etiqueta de Outer Wilds se ve gris

### Requirement: Siempre oscura hasta el tema claro
Hasta que exista el tema claro, la app MUST verse oscura, también con el sistema en modo claro.

#### Scenario: Sistema en modo claro
- **WHEN** el celu del usuario está en modo claro y abre la app
- **THEN** la ve con el fondo oscuro de Selva de noche

### Requirement: Ventanas medianas
De 1024 a 1279 px de ancho, la barra de arriba SHALL entrar en un solo renglón. Para eso, el buscador SHALL mostrarse como una lupa, que lleva a «¿Lo tengo?» con el cursor en su buscador, y «Agregar juego» solo con el «+». Los dos SHALL conservar su nombre para el lector de pantalla.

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

## REMOVED Requirements

### Requirement: Secciones todavía sin construir
**Reason**: Todas las secciones están construidas desde `09`, así que ninguna muestra ya el aviso «Próximamente».
**Migration**: Ninguna.
