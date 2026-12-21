# avisos Specification

## Purpose

Avisar al usuario, con notificaciones, de cobros, vencimientos y juegos deseados que están gratis, según cómo lo configure.

## Requirements

### Requirement: Configuración de avisos
Ajustes SHALL tener una sección «Avisos» donde el usuario elige cuántos días antes de cada cobro avisar (por defecto 3) y cuántos días antes de cada vencimiento (por defecto 7). Los avisos llegan como notificación a los dispositivos donde el usuario los activó.

#### Scenario: Cambiar los días
- **WHEN** el usuario pone 5 días para los cobros y Game Pass cobra el 18 nov
- **THEN** el aviso de ese cobro llega el 13 nov

### Requirement: Aviso de cobro
El sistema SHALL avisar una sola vez por cada cobro, el día que falten los días configurados, con el precio cargado.

#### Scenario: Tres días antes
- **WHEN** el aviso de cobro es de 3 días y Game Pass, a ARS 1000 por mes, cobra el 18 nov
- **THEN** el 15 nov llega «Game Pass te cobra ARS 1000 en 3 días» y no se repite

#### Scenario: Cobro sin precio
- **WHEN** corresponde avisar el cobro de una suscripción sin precio cargado
- **THEN** llega «Game Pass te cobra en 3 días»

### Requirement: Aviso de vencimiento
El sistema SHALL avisar una sola vez por cada vencimiento de una suscripción que no se renueva, el día que falten los días configurados.

#### Scenario: Siete días antes
- **WHEN** el aviso de vencimiento es de 7 días y Ubisoft+ vence el 22 nov
- **THEN** el 15 nov llega «Ubisoft+ vence en 7 días y no se renueva»

### Requirement: Horario de los avisos
Los avisos SHALL revisarse una vez por día y llegar el día que corresponde, nunca de noche: los de cobros y vencimientos a la mañana de Argentina, cerca de las 10 h; el de juegos gratis de Epic cerca de las 14 h, apenas cambian los gratis de Epic.

#### Scenario: Hora del aviso
- **WHEN** corresponde avisar un cobro un día dado
- **THEN** el aviso llega esa mañana, entre las 9 y las 11 h de Argentina

#### Scenario: Hora del aviso de Epic
- **WHEN** el jueves a las 12 h de Argentina Epic cambia los gratis de la semana y Frostpunk, que está en «Backlog» sin copias, pasa a estar gratis
- **THEN** «Frostpunk está gratis en Epic Games hasta el jue 18 dic» llega ese mismo jueves, entre las 13 y las 15 h de Argentina

### Requirement: Interruptores de avisos
El sistema SHALL ofrecer interruptores para «Antes de agregar algo que ya tenés», apagado por defecto, y «Juegos que querés y están gratis», prendido por defecto. «Bajadas de precio» MUST verse deshabilitado, con la etiqueta «Próximamente».

#### Scenario: Usuario nuevo
- **WHEN** un usuario entra por primera vez a los avisos
- **THEN** «Antes de agregar algo que ya tenés» está apagado y «Juegos que querés y están gratis», prendido

### Requirement: Aviso antes de agregar algo que ya tenés
Con el interruptor «Antes de agregar algo que ya tenés» prendido, cuando el usuario agrega a mano una copia propia a un juego que ya es propio, el sistema SHALL avisar dónde lo tiene y pedir confirmación. No pregunta en la importación ni en la sincronización, ni en los juegos donde el usuario apagó «Avisar si está repetido».

#### Scenario: Agregar algo que ya tiene
- **WHEN** el interruptor está prendido y el usuario agrega una copia de Epic a Hades, que ya tiene comprado en Steam
- **THEN** ve «Ya tenés Hades en Steam (comprado, nov 2021). ¿Lo agregás igual?» y puede confirmar o cancelar

#### Scenario: Interruptor apagado
- **WHEN** el interruptor está apagado y el usuario agrega una copia de Epic a Hades
- **THEN** la copia se agrega sin preguntar

#### Scenario: Importación
- **WHEN** el interruptor está prendido y una importación suma una copia de Epic a Hades
- **THEN** la copia se agrega sin preguntar

#### Scenario: Juego con el aviso de repetido apagado
- **WHEN** el interruptor está prendido, el usuario apagó «Avisar si está repetido» en Stardew Valley y le agrega otra copia propia
- **THEN** la copia se agrega sin preguntar

### Requirement: Juegos deseados gratis en Epic
Una vez por día, el sistema SHALL revisar los juegos gratis de Epic Games y avisar si alguno está en «Quiero jugarlo» o en «Backlog» y el usuario no tiene una copia propia vigente (Comprado, Gratis, Físico u Otro), una sola vez por cada promoción. Una copia Familia o Suscripción no cuenta como propia. El aviso dice hasta cuándo es gratis y abre la página del juego en Epic.

#### Scenario: Juego deseado gratis
- **WHEN** Frostpunk está en «Backlog» sin copias y aparece entre los gratis de Epic hasta el 18 dic
- **THEN** llega una sola vez «Frostpunk está gratis en Epic Games hasta el jue 18 dic», y al tocarlo se abre su página en Epic

#### Scenario: Ya lo tiene
- **WHEN** Hades está en «Quiero jugarlo» con una copia Comprado en Steam y aparece entre los gratis de Epic
- **THEN** no llega ningún aviso

#### Scenario: Lo juega por suscripción
- **WHEN** Forza Horizon 5 está en «Backlog» con una copia Suscripción de Game Pass y aparece entre los gratis de Epic
- **THEN** llega «Forza Horizon 5 está gratis en Epic Games» con hasta cuándo

### Requirement: Notificaciones en cada dispositivo
Las notificaciones SHALL activarse en cada dispositivo, desde Ajustes › Avisos, y el permiso del navegador se pide recién al activarlas. Si el dispositivo no las permite o el permiso está negado, MUST explicar qué hacer. Si no están activadas en ningún dispositivo, Ajustes › Avisos lo dice. El usuario MUST poder desactivarlas en un dispositivo y mandarse una notificación de prueba.

#### Scenario: Activar en el celu
- **WHEN** el usuario toca «Recibir avisos en este dispositivo» en su celu y acepta el permiso
- **THEN** los avisos le llegan al celu, y a la PC no hasta que los active ahí

#### Scenario: iPhone sin instalar
- **WHEN** el usuario quiere activar los avisos en un iPhone sin haber instalado la app
- **THEN** ve que en iPhone las notificaciones solo funcionan con la app instalada, con el acceso a «Instalar la app»

#### Scenario: Permiso negado
- **WHEN** el usuario negó el permiso de notificaciones en el navegador
- **THEN** ve que tiene que volver a permitirlas desde la configuración del navegador para ese sitio

#### Scenario: Ningún dispositivo
- **WHEN** el usuario no activó los avisos en ningún dispositivo
- **THEN** Ajustes › Avisos dice «Todavía no activaste los avisos en ningún dispositivo: no te va a llegar ninguno»

#### Scenario: Desactivar en un dispositivo
- **WHEN** el usuario activó los avisos en el celu y en la PC, y los desactiva en la PC
- **THEN** los avisos siguientes llegan solo al celu

#### Scenario: Notificación de prueba
- **WHEN** el usuario toca «Mandar una de prueba» en el celu
- **THEN** le llega al celu «Las notificaciones de Tukiteca andan»
