# pwa Specification

## Purpose

Que Ludoteca se pueda instalar como una app y que la biblioteca, las fichas y «¿Lo tengo?» se puedan consultar sin conexión.

## Requirements

### Requirement: App instalable
Tukiteca SHALL poder instalarse en Android, iPhone y la PC con el nombre «Tukiteca», el ícono del cofre y el fondo oscuro de Selva de noche, y abrirse sin la barra del navegador. En la PC se abre en su propia ventana, que se puede mover, achicar y maximizar, con su ícono en la barra de tareas.

#### Scenario: Instalar en Android
- **WHEN** el usuario abre Tukiteca en Chrome de Android y elige «Instalar app»
- **THEN** aparece el ícono del cofre con el nombre «Tukiteca» en el inicio, y al abrirla no se ve la barra del navegador

#### Scenario: Instalar en iPhone
- **WHEN** el usuario elige «Agregar a inicio» en Safari
- **THEN** aparece el ícono del cofre con el nombre «Tukiteca» en el inicio

#### Scenario: Instalar en la PC
- **WHEN** el usuario instala Tukiteca desde Chrome o Edge en la PC
- **THEN** la app se abre en su propia ventana, sin la barra del navegador, y tiene el ícono del cofre en la barra de tareas

### Requirement: Instalar desde Ajustes
Ajustes SHALL ofrecer «Instalar la app»: en Android y en la PC, un botón que abre la instalación del navegador; en iPhone, los pasos para agregarla a inicio desde Safari. Si la app ya está instalada, no se muestra. Si el navegador no permite instalarla, dice en qué navegadores se puede.

#### Scenario: Instalar desde Ajustes
- **WHEN** el usuario abre Ajustes en Chrome de Android y toca «Instalar la app»
- **THEN** se abre la instalación del navegador

#### Scenario: Pasos en iPhone
- **WHEN** el usuario abre Ajustes en Safari de iPhone
- **THEN** ve los pasos para agregar Tukiteca a inicio, en lugar del botón

#### Scenario: Ya instalada
- **WHEN** el usuario abre Ajustes desde la app instalada
- **THEN** no ve «Instalar la app»

### Requirement: Lectura sin conexión
Sin conexión, el sistema SHALL mostrar la biblioteca y «¿Lo tengo?» completos, con los últimos datos descargados (los nombres alternativos de los juegos incluidos), y un aviso fijo arriba que dice desde cuándo son esos datos. De cada ficha muestra siempre lo que ya está en la biblioteca (estado, puntaje, horas, copias y etiquetas); el diario y la reseña, solo si el usuario abrió esa ficha con conexión en ese dispositivo. Las portadas que ya se vieron se muestran; las demás, con la portada vacía.

#### Scenario: «¿Lo tengo?» sin señal
- **WHEN** el usuario busca «civ» en «¿Lo tengo?» sin conexión
- **THEN** ve el veredicto de Civilization VI y arriba el aviso «Sin conexión · Datos de hace 2 h. Para guardar cambios necesitás conexión.»

#### Scenario: Otro nombre sin señal
- **WHEN** el usuario tiene Grand Theft Auto V y busca «GTA 5» en «¿Lo tengo?» sin conexión
- **THEN** ve el veredicto de Grand Theft Auto V

#### Scenario: Sin resultados sin señal
- **WHEN** el usuario busca sin conexión un juego que no está en su biblioteca
- **THEN** ve «No está en tu biblioteca. Sin conexión no pudimos buscarlo por otros nombres.», y no el veredicto de que no lo tiene

#### Scenario: Ficha abierta antes
- **WHEN** el usuario abrió la ficha de Hades con conexión y después la abre sin conexión
- **THEN** ve su diario y su reseña

#### Scenario: Ficha nunca abierta
- **WHEN** el usuario abre sin conexión la ficha de un juego que nunca abrió en ese dispositivo
- **THEN** ve su estado, puntaje, horas, copias y etiquetas, y en lugar del diario y la reseña, «El diario y la reseña de este juego no están guardados en este dispositivo. Para verlos sin conexión, abrí la ficha una vez con conexión.»

### Requirement: Página lenta
Si una página tarda más del tiempo máximo pero el dispositivo tiene señal, el sistema SHALL mostrar la copia guardada como sin conexión, con un aviso arriba que dice que no pudo cargar los datos nuevos y que vuelve a intentar, sin decir «Sin conexión», y recargar la página solo cuando responda.

#### Scenario: Página lenta
- **WHEN** el usuario abre la biblioteca, la página tarda más del tiempo máximo y el celu tiene señal
- **THEN** ve la copia guardada con el aviso «No pudimos cargar los datos nuevos · Datos de hace 2 h. Volvemos a intentar en unos segundos.», y la página se recarga sola cuando responde

### Requirement: Acciones deshabilitadas sin conexión
Sin conexión, las acciones que guardan cambios SHALL quedar deshabilitadas, y el aviso fijo de arriba explica por qué. Las pantallas que necesitan conexión para funcionar, como agregar un juego o importar, lo dicen en lugar de fallar.

#### Scenario: Cambiar estado sin conexión
- **WHEN** el usuario abre la ficha de un juego sin conexión
- **THEN** «Cambiar estado» está deshabilitado y el aviso de arriba dice «Para guardar cambios necesitás conexión.»

### Requirement: Volver a estar en línea
Al recuperar la conexión, el sistema SHALL actualizar solo los datos y volver a habilitar las acciones.

#### Scenario: Vuelve la señal
- **WHEN** el celu recupera la conexión con la app abierta
- **THEN** los datos se actualizan, desaparece el aviso de sin conexión y las acciones vuelven a habilitarse

### Requirement: Cerrar sesión borra la copia
Al cerrar sesión, el sistema SHALL borrar del dispositivo la copia de la biblioteca, las fichas guardadas, las portadas y las búsquedas recientes de «¿Lo tengo?».

#### Scenario: Cerrar sesión
- **WHEN** el usuario cierra sesión y después abre la app sin conexión
- **THEN** no ve ningún dato de su biblioteca

#### Scenario: Búsquedas recientes al cerrar sesión
- **WHEN** el usuario buscó «Hades» en «¿Lo tengo?», cierra sesión y vuelve a entrar
- **THEN** «Hades» no está en las búsquedas recientes

### Requirement: Versión nueva
Cuando se publica una versión nueva de la app, el sistema SHALL pasar a usarla solo la próxima vez que el usuario abre la app, sin mostrar un cartel ni pedirle nada.

#### Scenario: Versión nueva
- **WHEN** se publicó una versión nueva y el usuario abre la app instalada con conexión
- **THEN** usa la versión nueva sin tocar nada
