# estados-propios Specification

## Purpose

Permitir que el usuario adapte los estados y los motivos a su forma de jugar, sin romper los grupos fijos de los que dependen los filtros y las estadísticas, y anotar por qué abandona un juego.

## Requirements

### Requirement: Editar estados
El sistema SHALL permitir renombrar un estado y reordenarlo dentro de su grupo. Un estado por defecto renombrado MUST conservar su función, y todo texto de la app que nombra un estado MUST mostrar su nombre actual. El color de un estado es siempre el de su grupo (con las excepciones de `estados`: «Quiero jugarlo» en naranja, «En pausa» en un verde más hondo y «Lo probé» en lila) y no se puede cambiar.

#### Scenario: Renombrar «Quiero jugarlo»
- **WHEN** el usuario renombra «Quiero jugarlo» a «Lo próximo»
- **THEN** los juegos que estaban en «Quiero jugarlo» se ven en «Lo próximo» y los avisos de juegos gratis los siguen teniendo en cuenta

#### Scenario: Nombre nuevo en todos lados
- **WHEN** el usuario renombra «Abandonado» a «Lo dejé»
- **THEN** Ajustes dice «Lo dejé pide motivo», la sección de motivos dice que aparecen al pasar un juego a «Lo dejé», y ningún texto de la app (biblioteca, ficha, importación, ayudas) sigue diciendo «Abandonado» para ese estado

#### Scenario: Orden en el selector de estado
- **WHEN** el usuario pone «Rejugando» primero en el grupo En curso
- **THEN** al cambiar el estado de un juego, el grupo En curso ofrece primero «Rejugando», en el orden que eligió

#### Scenario: Orden en los filtros
- **WHEN** el usuario reordena los estados de un grupo
- **THEN** los filtros de la biblioteca muestran ese grupo en el mismo orden

### Requirement: Restaurar el nombre de un estado
Un estado por defecto renombrado SHALL ofrecer «Restaurar nombre» (un ícono de flechas en círculo, en el lugar donde los estados propios tienen la «×»), que le devuelve su nombre de fábrica, en el idioma elegido. Un estado por defecto que conserva su nombre MUST NOT mostrar ese botón.

#### Scenario: Restaurar «Abandonado»
- **WHEN** el usuario renombró «Abandonado» a «Lo dejé» y toca «Restaurar nombre»
- **THEN** el estado vuelve a llamarse «Abandonado», y «Abandoned» con la interfaz en inglés

#### Scenario: Sin renombrar
- **WHEN** «Jugando» conserva su nombre de fábrica
- **THEN** su fila no muestra «Restaurar nombre»

### Requirement: Crear estados
El sistema SHALL permitir crear un estado nuevo dentro de un grupo, que toma el color de su grupo y va al final del grupo. Los estados creados por el usuario muestran la marca «TUYO».

#### Scenario: Estado «Rejugando»
- **WHEN** el usuario crea «Rejugando» en el grupo En curso
- **THEN** «Rejugando» aparece al final de En curso, en verde lima, con la marca «TUYO», y se puede asignar a cualquier juego

### Requirement: Desactivar estados
El sistema SHALL permitir desactivar y volver a activar cualquier estado. Un estado desactivado no se ofrece al cambiar de estado ni en la importación, pero los juegos que lo tienen lo conservan. Se dice «desactivar» para no confundirlo con ocultar un juego.

#### Scenario: Desactivar «Lo probé»
- **WHEN** el usuario desactiva «Lo probé» y Hades está en «Lo probé»
- **THEN** «Lo probé» no aparece al cambiar de estado y Hades sigue en «Lo probé»

### Requirement: Borrar estados propios
El sistema SHALL permitir borrar un estado creado por el usuario. Si algún juego lo tiene, antes de borrarlo MUST preguntar a qué estado pasan esos juegos, ofreciendo los estados activos y sin ninguno elegido de antemano; los pasa todos, cada uno con su cambio en el diario, y recién ahí lo borra. Los estados por defecto MUST NOT poder borrarse; solo desactivarse.

#### Scenario: Estado en uso
- **WHEN** el usuario quiere borrar «Rejugando» y 2 juegos lo tienen
- **THEN** ve «Rejugando» tiene 2 juegos. Para borrarlo, primero elegí a qué estado los pasás., con un selector «Pasarlos a» cerrado que dice «Elegí un estado» y ofrece los estados activos agrupados, sin «Rejugando», y «Pasar y borrar» no se habilita hasta que elige uno

#### Scenario: Pasar y borrar
- **WHEN** el usuario borra «Rejugando», elige «Jugando» y toca «Pasar y borrar»
- **THEN** los 2 juegos quedan en «Jugando», cada diario muestra «Pasó a Jugando» y «Rejugando» desaparece

#### Scenario: Pasar a «Abandonado»
- **WHEN** el usuario borra un estado propio y pasa sus juegos a «Abandonado»
- **THEN** no aparece el formulario de motivos y cada juego guarda sus horas jugadas en el diario

#### Scenario: Estado sin juegos
- **WHEN** el usuario borra un estado propio que ningún juego tiene
- **THEN** solo se le pide confirmar, y el estado desaparece

### Requirement: Motivos editables
El sistema SHALL arrancar con los motivos Me aburrió, Muy difícil, Problemas técnicos, Me falta tiempo, Lo retomo después y Sin gente para jugar, y permitir agregar, renombrar y quitar motivos. Un motivo quitado MUST seguir viéndose en el diario donde ya se usó.

#### Scenario: Quitar un motivo usado
- **WHEN** el usuario quita «Muy difícil», que ya usó en Elden Ring
- **THEN** «Muy difícil» deja de ofrecerse y el diario de Elden Ring lo sigue mostrando

### Requirement: Formulario al abandonar
Al pasar un juego a «Abandonado», y solo a ese estado, el sistema SHALL mostrar un formulario opcional que pregunta «¿Por qué lo dejás?», con los motivos (selección múltiple) y una nota, y un «Saltear» bien visible. Las horas jugadas de ese momento se guardan solas. Todo queda en el diario.

#### Scenario: Abandonar con motivo
- **WHEN** el usuario pasa GTA V, con 14 h jugadas, a «Abandonado» y elige «Me aburrió»
- **THEN** GTA V queda en «Abandonado» y el diario muestra «Pasó a Abandonado · Me aburrió · con 14 h jugadas»

#### Scenario: Saltear
- **WHEN** el usuario pasa un juego a «Abandonado» y toca «Saltear»
- **THEN** el cambio de estado se guarda igual, sin motivo ni nota

#### Scenario: Otros estados
- **WHEN** el usuario pasa un juego a «En pausa» o a «Lo probé»
- **THEN** el estado cambia sin mostrar el formulario

### Requirement: Motivo en la biblioteca
Un juego en «Abandonado» con al menos un motivo SHALL mostrar en su tarjeta un ícono «i» chico, en la misma fila de etiquetas y sin agregar alto a la tarjeta. Al pasar el mouse, o al tocarlo en el celu, una ventanita pegada al ícono (arriba o abajo, según el espacio, y siempre dentro de la pantalla) muestra solo los motivos. Sin motivos no hay ícono: la nota y las horas quedan en el diario.

#### Scenario: Tarjeta con motivo
- **WHEN** GTA V está en «Abandonado» con los motivos «Me aburrió» y «Problemas técnicos», 14 h jugadas y una nota
- **THEN** su tarjeta muestra el ícono «i», del mismo alto que las demás tarjetas de la fila, y al pasar el mouse se ve junto al ícono «Me aburrió · Problemas técnicos», sin las horas ni la nota

#### Scenario: Abandono sin motivos
- **WHEN** un juego está en «Abandonado» solo con una nota, o sin nada anotado
- **THEN** su tarjeta no muestra el ícono «i»
