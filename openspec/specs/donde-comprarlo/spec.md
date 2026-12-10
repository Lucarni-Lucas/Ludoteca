# donde-comprarlo Specification

## Purpose

Anotar dónde y, si se quiere, a qué precio vio el usuario un juego que todavía no tiene (por ejemplo, el precio de una oferta), para recordarlo cuando lo quiera comprar.

## Requirements

### Requirement: Anotar dónde comprarlo
El sistema SHALL permitir anotar, para un juego, uno o varios lugares donde comprarlo. Solo la tienda es obligatoria; el link, el precio con su moneda y la fecha en que se vio (por defecto, hoy) son opcionales.

#### Scenario: Con precio
- **WHEN** el usuario anota Balatro en Steam a ARS 1000, con su link
- **THEN** el juego muestra «Steam · ARS 1000 · Visto el 5 nov»

#### Scenario: Solo la tienda
- **WHEN** el usuario anota Frostpunk en Microsoft Store, sin link ni precio
- **THEN** el juego muestra «Microsoft Store»

#### Scenario: Precio sin moneda
- **WHEN** el usuario escribe un precio y no elige moneda
- **THEN** ve «Elegí la moneda del precio» y no se guarda

### Requirement: Moneda
La moneda SHALL elegirse de una lista desplegable con todas las monedas del mundo, cada una con su código y su nombre en el idioma del usuario («ARS · Peso argentino»), con ARS y USD primero y un buscador dentro de la lista.

#### Scenario: Buscar una moneda
- **WHEN** el usuario escribe «euro» en la lista de monedas
- **THEN** ve «EUR · Euro» para elegir

### Requirement: Mostrar dónde comprarlo
Los juegos sin copias propias vigentes que tengan algo anotado SHALL mostrar lo anotado más recientemente en la biblioteca, en «¿Lo tengo?» y en la ficha.

#### Scenario: Tarjeta de la biblioteca
- **WHEN** el usuario mira Balatro en la biblioteca
- **THEN** la tarjeta muestra «Dónde comprarlo: Steam · ARS 1000»

### Requirement: Aviso de precio viejo
Si el precio mostrado se vio hace más de 30 días, el sistema SHALL avisar que puede haber cambiado, indicando hace cuánto se vio. Lo anotado sin precio no muestra este aviso.

#### Scenario: Precio de hace dos meses
- **WHEN** el precio de Balatro se vio hace 2 meses
- **THEN** se muestra «Precio de hace 2 meses, puede haber cambiado»

### Requirement: Ir a la tienda y editar
Lo anotado con link SHALL ofrecer «Ir a la tienda», que abre el link en otra pestaña. Todo lo anotado se puede editar o borrar.

#### Scenario: Actualizar el precio
- **WHEN** el usuario edita el precio de Balatro a ARS 900 con la fecha de hoy
- **THEN** se guarda y desaparece el aviso de precio viejo
