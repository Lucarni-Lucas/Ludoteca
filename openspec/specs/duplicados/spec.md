# duplicados Specification

## Purpose

Avisar cuando un juego está repetido en la biblioteca, sin molestar con los que el usuario ya sabe que tiene dos veces.

## Requirements

### Requirement: Qué es un duplicado
Un juego SHALL considerarse duplicado cuando tiene dos o más copias vigentes propias (Comprado, Gratis, Físico u Otro) y el usuario no apagó «Avisar si está repetido» en ese juego.

#### Scenario: Gratis en Epic y comprado en Steam
- **WHEN** Civilization VI tiene una copia vigente «Epic Games · Gratis» y otra «Steam · Comprado»
- **THEN** Civilization VI es un duplicado

#### Scenario: Aviso apagado
- **WHEN** Stardew Valley tiene una copia en Steam y otra física de Switch, y el usuario apagó «Avisar si está repetido» en Stardew Valley
- **THEN** Stardew Valley no es un duplicado

#### Scenario: Copias que no son propias
- **WHEN** un juego tiene una copia Comprado y otra Suscripción
- **THEN** no es un duplicado

### Requirement: Aviso en la biblioteca
Si hay juegos duplicados, la biblioteca SHALL mostrar arriba un solo aviso que los resume, plegado: «N juegos están dos veces en tu biblioteca». Al desplegarlo lista cada juego con dónde y cuándo consiguió cada copia, y las opciones «Ver el juego» y «No avisar más». La portada del juego no lleva ninguna marca.

#### Scenario: Varios duplicados
- **WHEN** el usuario abre la biblioteca con Civilization VI, Limbo y GTA V duplicados
- **THEN** ve un solo aviso, «3 juegos están dos veces en tu biblioteca», plegado

#### Scenario: Ver la lista
- **WHEN** el usuario despliega el aviso
- **THEN** ve Civilization VI con «Epic Games · Gratis · may 2020» y «Steam · Comprado · ago 2023», con «Ver el juego» y «No avisar más»

#### Scenario: Sin duplicados
- **WHEN** ningún juego es duplicado
- **THEN** la biblioteca no muestra el aviso

### Requirement: No avisar más
«No avisar más» SHALL apagar «Avisar si está repetido» en ese juego, y el juego sale del aviso. «No avisar por ninguno» MUST hacer lo mismo con todos los juegos del aviso a la vez, y el aviso desaparece.

#### Scenario: Un juego
- **WHEN** el usuario toca «No avisar más» en Civilization VI
- **THEN** Civilization VI sale del aviso, que pasa a decir «2 juegos están dos veces en tu biblioteca»

#### Scenario: Todos
- **WHEN** el usuario toca «No avisar por ninguno»
- **THEN** el aviso desaparece y ninguno de esos juegos vuelve a avisar

#### Scenario: Copia nueva
- **WHEN** después de apagar el aviso de Civilization VI, el usuario le agrega una tercera copia propia
- **THEN** Civilization VI vuelve a avisar: agregar una copia propia prende otra vez «Avisar si está repetido»

### Requirement: Avisar si está repetido
La ficha de cada juego SHALL tener la opción «Avisar si está repetido», prendida por defecto, para apagarla o volver a prenderla.

#### Scenario: Volver a prender
- **WHEN** el usuario prende otra vez «Avisar si está repetido» en Stardew Valley, que tiene dos copias propias
- **THEN** Stardew Valley vuelve a aparecer en el aviso de la biblioteca
