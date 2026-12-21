## MODIFIED Requirements

### Requirement: Aviso en la biblioteca
Si hay juegos duplicados, Mis juegos SHALL mostrar arriba de los juegos un solo aviso que los resume, con «Ver cuáles»: en la PC, «N juegos están dos veces en tu biblioteca»; en el celu, «N juegos repetidos», en un solo renglón. «Ver cuáles» SHALL abrir la lista en una ventana en la PC y en una hoja en el celu: cada juego con dónde y cuándo consiguió cada copia, «Ver el juego» y «No avisar más», y al final «No avisar por ninguno». La portada del juego no lleva ninguna marca.

#### Scenario: Varios duplicados
- **WHEN** el usuario abre Mis juegos en la PC con Civilization VI, Limbo y GTA V duplicados
- **THEN** ve un solo aviso, «3 juegos están dos veces en tu biblioteca», sin la lista

#### Scenario: Ver la lista
- **WHEN** el usuario toca «Ver cuáles»
- **THEN** ve Civilization VI con «Epic Games · Gratis · may 2020» y «Steam · Comprado · ago 2023», con «Ver el juego» y «No avisar más»

#### Scenario: Sin duplicados
- **WHEN** ningún juego es duplicado
- **THEN** Mis juegos no muestra el aviso

#### Scenario: Aviso en el celu
- **WHEN** el usuario abre Mis juegos en 390 px con Civilization VI y Limbo duplicados
- **THEN** ve «2 juegos repetidos» y «Ver cuáles» en un renglón, y al tocarlo se abre una hoja con los dos
