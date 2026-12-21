## MODIFIED Requirements

### Requirement: Mostrar dónde comprarlo
Los juegos sin copias propias vigentes que tengan algo anotado SHALL mostrar lo anotado más recientemente en Mis juegos, en «¿Lo tengo?» y en la ficha. En Mis juegos SHALL ser un carrito en el renglón de las copias, sin sumar alto: al pasar el mouse o tocarlo, una ventanita dice dónde y a qué precio.

#### Scenario: Tarjeta de la biblioteca
- **WHEN** el usuario pasa el mouse por el carrito de Balatro en Mis juegos
- **THEN** una ventanita dice «Dónde comprarlo: Steam · ARS 1000»

#### Scenario: Carrito en el celu
- **WHEN** el usuario toca el carrito de Balatro en 390 px
- **THEN** ve la ventanita dentro de la pantalla y no se abre la ficha

#### Scenario: Nada anotado
- **WHEN** Frostpunk no tiene copias ni nada anotado
- **THEN** no muestra el carrito
