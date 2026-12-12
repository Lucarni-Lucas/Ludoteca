## ADDED Requirements

### Requirement: Filtro por etiqueta
La biblioteca SHALL tener un filtro por las etiquetas libres que el usuario usa, que se combina con los demás filtros. Elegir varias etiquetas muestra los juegos que tienen cualquiera de ellas.

#### Scenario: Una etiqueta
- **WHEN** el usuario elige la etiqueta «Para jugar con amigos»
- **THEN** ve solo los juegos con esa etiqueta

#### Scenario: Combinada con el estado
- **WHEN** el usuario elige la etiqueta «Narrativo» y el grupo «Sin empezar»
- **THEN** ve solo los juegos narrativos que todavía no empezó

#### Scenario: Sin etiquetas
- **WHEN** el usuario todavía no le puso etiquetas a ningún juego
- **THEN** el filtro por etiqueta no aparece
