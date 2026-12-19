## MODIFIED Requirements

### Requirement: Colores de los estados
Cada estado SHALL mostrarse con el color de su grupo: verde lima para En curso, gris para Sin empezar, celeste para Terminado y rojo para Dejado. En Sin empezar, «Quiero jugarlo» MUST verse en naranja. En En curso, «En pausa» MUST verse en un verde más hondo que el lima de «Jugando», para diferenciarlos. En Dejado, «Lo probé» MUST verse en lila: probar un juego y que no enganche no es algo negativo.

#### Scenario: Color de «Quiero jugarlo»
- **WHEN** se muestra un juego en «Quiero jugarlo»
- **THEN** su etiqueta de estado se ve en naranja

#### Scenario: Color de «Lo probé»
- **WHEN** se muestra un juego en «Lo probé»
- **THEN** su etiqueta de estado se ve en lila y la de «Abandonado», en rojo

#### Scenario: Estado propio de Sin empezar
- **WHEN** el usuario creó el estado «Para el verano» en el grupo Sin empezar y le puso ese estado a Outer Wilds
- **THEN** la etiqueta de Outer Wilds se ve gris
