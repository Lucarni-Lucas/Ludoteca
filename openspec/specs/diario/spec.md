# diario Specification

## Purpose

Llevar el diario de cada juego (lo que el usuario anota y los cambios de estado) y calcular las horas jugadas de forma única, sin contar dos veces.

## Requirements

### Requirement: Diario del juego
La ficha de cada juego SHALL mostrar su diario, con las entradas anotadas y los cambios de estado, y un encabezado con la cantidad de sesiones (entradas con tiempo jugado) y sus horas. Las entradas se ordenan por fecha, de la más nueva a la más vieja; entre entradas del mismo día, la última cargada va arriba.

#### Scenario: Diario de Disco Elysium
- **WHEN** el usuario abre la ficha de Disco Elysium
- **THEN** ve «Diario · 9 sesiones · 18 h» y las entradas ordenadas de la más nueva a la más vieja

#### Scenario: Dos entradas del mismo día
- **WHEN** el usuario anota hoy una sesión de Disco Elysium y después una nota con fecha de hoy
- **THEN** la nota aparece arriba de la sesión

### Requirement: Anotar en el diario
El sistema SHALL permitir «Anotar en el diario» con una fecha (por defecto hoy), un tiempo jugado opcional y un texto opcional, y después editar o borrar lo anotado. MUST tener al menos el tiempo o el texto. Una entrada con tiempo cuenta como sesión; una sin tiempo es una nota y no suma horas.

#### Scenario: Sesión con nota
- **WHEN** el usuario anota hoy 2 h 10 min con el texto «Me cuesta dejar de leer cada diálogo»
- **THEN** la entrada aparece arriba de todo en el diario y cuenta como sesión

#### Scenario: Solo el tiempo
- **WHEN** el usuario anota 45 min sin texto
- **THEN** se guarda como sesión de 45 min

#### Scenario: Solo el texto
- **WHEN** el usuario anota «Arranqué con un detective que duda de todo» sin tiempo
- **THEN** se guarda como nota, con la fecha y sin duración

#### Scenario: Entrada vacía
- **WHEN** el usuario intenta guardar sin tiempo ni texto
- **THEN** ve «Anotá cuánto jugaste o escribí algo» y no se guarda

#### Scenario: Fecha vieja
- **WHEN** el usuario anota en Hollow Knight una nota con fecha 3 de marzo de 2024 y su diario tiene sesiones de 2023 y de 2025
- **THEN** la nota aparece debajo de las sesiones de 2025 y arriba de las de 2023

#### Scenario: Las notas no suman horas
- **WHEN** el usuario anota una nota en Stardew Valley, que tiene sesiones de 2 h 10 min y 3 h 05 min
- **THEN** el encabezado sigue diciendo «Diario · 2 sesiones · 5 h 15 min» y las horas jugadas no cambian

#### Scenario: Borrar una entrada
- **WHEN** el usuario borra una entrada y confirma
- **THEN** la entrada desaparece del diario

### Requirement: Nota al agregar un juego
El formulario para agregar un juego, desde IGDB o a mano, SHALL permitir escribir una nota opcional, que queda en el diario del juego con la fecha del día.

#### Scenario: Agregar con nota
- **WHEN** el usuario agrega Outer Wilds con la nota «Me lo recomendó Martín»
- **THEN** el diario de Outer Wilds muestra esa nota con la fecha de hoy

#### Scenario: Agregar sin nota
- **WHEN** el usuario agrega un juego sin escribir la nota
- **THEN** el diario del juego no tiene entradas anotadas

### Requirement: Cambios de estado en el diario
Cada cambio de estado SHALL aparecer en el diario con su fecha y el estado nuevo, junto con lo que se haya anotado al abandonar el juego. Un cambio de estado se puede borrar del diario, con confirmación, pero no editar. Borrarlo no cambia el estado actual del juego ni desde cuándo está en él; si tenía motivos o nota del abandono, se borran con él.

#### Scenario: Abandonado con motivo
- **WHEN** el usuario pasó GTA V a «Abandonado» con el motivo «Me aburrió», con 14 h jugadas
- **THEN** el diario muestra «Pasó a Abandonado · Me aburrió · con 14 h jugadas» con la fecha

#### Scenario: Cambio sin motivo
- **WHEN** el usuario pasa Hades a «Jugando»
- **THEN** el diario muestra «Pasó a Jugando» con la fecha

### Requirement: Horas jugadas
Las horas jugadas de un juego SHALL ser: el total cargado a mano si existe; si no, la suma de las horas que informan sus tiendas; si ninguna tienda informa más de 0 h, la suma de las sesiones del diario.

#### Scenario: Total a mano
- **WHEN** el usuario cargó a mano 70 h para Hades, que en Steam tiene 64 h
- **THEN** Hades muestra 70 h

#### Scenario: Horas de la tienda
- **WHEN** Hades tiene 64 h en Steam, no tiene total a mano y el usuario anotó sesiones por 5 h
- **THEN** Hades muestra 64 h, y las sesiones quedan solo como recuerdo en el diario

#### Scenario: Suma de sesiones
- **WHEN** Stardew Valley solo tiene una copia física de Switch y sesiones de 2 h 10 min y 3 h 05 min
- **THEN** Stardew Valley muestra 5.3 h (las horas jugadas se muestran con un decimal)

#### Scenario: Tienda en cero
- **WHEN** Celeste tiene 0 h en Steam y sesiones por 3 h
- **THEN** Celeste muestra 3 h

#### Scenario: Borrar el total a mano
- **WHEN** el usuario borra el total a mano de Hades
- **THEN** Hades vuelve a mostrar las 64 h de Steam

#### Scenario: Borrar un cambio de estado
- **WHEN** el usuario borra «Pasó a Quiero jugarlo» del diario de Petit Planet, que hoy está en Backlog, y confirma
- **THEN** esa línea desaparece del diario y Petit Planet sigue en Backlog, desde la misma fecha

#### Scenario: Borrar un abandono con motivo
- **WHEN** el usuario borra «Pasó a Abandonado · Me aburrió · con 14 h jugadas» del diario de GTA V, que sigue en «Abandonado»
- **THEN** la confirmación avisa que también se borran los motivos, y después de confirmar GTA V sigue en «Abandonado» y su tarjeta ya no muestra el ícono «i»
