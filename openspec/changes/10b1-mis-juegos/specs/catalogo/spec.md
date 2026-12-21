## MODIFIED Requirements

### Requirement: Estado inicial
Un juego recién agregado SHALL quedar en «Backlog», tenga copias o no, salvo que el usuario elija otro estado.

#### Scenario: Agregado sin copias
- **WHEN** el usuario agrega un juego desde IGDB sin indicar cómo lo tiene
- **THEN** el juego queda en «Backlog» y su tarjeta muestra «Sin copias»

#### Scenario: Agregado con copia
- **WHEN** el usuario carga a mano un juego indicando que lo tiene gratis en itch.io y no elige estado
- **THEN** el juego queda en «Backlog»
