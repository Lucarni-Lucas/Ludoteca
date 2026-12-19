## MODIFIED Requirements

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
