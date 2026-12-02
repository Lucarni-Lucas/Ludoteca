## MODIFIED Requirements

### Requirement: Filtro por tienda y por tipo de copia
El sistema SHALL filtrar por tienda y por tipo de copia (Comprado, Gratis, Suscripción, Familia, Físico, Otro, Ya no lo tengo), con selección múltiple y la cantidad de juegos de cada opción. Las tiendas que ofrece el filtro SHALL ser las de los juegos que se ven con la opción elegida en «Ocultos»: una tienda cuyos juegos están todos ocultos no se ofrece con «No mostrar», y sí con «Mostrar ocultos» o «Solo ocultos».

#### Scenario: Tipo Otro
- **WHEN** el usuario elige el tipo «Otro»
- **THEN** ve los juegos que tienen al menos una copia de tipo Otro, tengan detalle o no

#### Scenario: Ya no lo tengo
- **WHEN** el usuario elige el tipo «Ya no lo tengo»
- **THEN** ve los juegos que tienen al menos una copia marcada «Ya no lo tengo»

#### Scenario: Tienda con todos sus juegos ocultos
- **WHEN** la única copia de Xbox del usuario es la de Microsoft Solitaire Collection, que está oculto
- **THEN** con «No mostrar» en «Ocultos» el filtro de tiendas no ofrece Xbox, y con «Mostrar ocultos» la ofrece con 1 juego
