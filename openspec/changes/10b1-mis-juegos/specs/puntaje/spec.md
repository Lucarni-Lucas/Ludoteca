## MODIFIED Requirements

### Requirement: Cómo se muestra el puntaje
El sistema SHALL mostrar el puntaje con su número y un decimal. Solo si el usuario activó «Mostrar etiqueta del puntaje» en Ajustes, el sistema SHALL mostrar al lado la etiqueta de su rango.

#### Scenario: Puntaje alto
- **WHEN** un juego tiene 9.8 y «Mostrar etiqueta del puntaje» está apagado
- **THEN** su tarjeta y su ficha muestran «9.8», sin «Excelente» ni otra etiqueta

#### Scenario: Puntaje con etiqueta
- **WHEN** un juego tiene 9.8 y «Mostrar etiqueta del puntaje» está prendido
- **THEN** su tarjeta muestra «9.8 · Excelente» y su ficha, «9.8 · Excelente»
