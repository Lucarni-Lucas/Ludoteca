# sincronizacion-steam Specification

## Purpose
Mantener al día las copias de Steam del usuario y sus horas jugadas sin que tenga que cargarlas, una vez hecha la carga inicial.

## Requirements

### Requirement: Sincronización diaria y a pedido
Con la cuenta de Steam conectada, el sistema SHALL sincronizar una vez por día y cada vez que el usuario toque «Sincronizar ahora».

#### Scenario: Sincronizar a pedido
- **WHEN** el usuario toca «Sincronizar ahora» en la tarjeta de Steam
- **THEN** la sincronización corre y la tarjeta muestra «hace un momento»

### Requirement: Carga inicial
Los juegos nuevos de Steam SHALL sumarse recién cuando la cuenta tiene hecha su carga inicial: el usuario confirmó en Importar los juegos de esa cuenta, o traer la cuenta desde Importar no dejó nada para revisar. La tarjeta de Steam SHALL decir «Confirmá la importación para que sumemos tus juegos nuevos» solo si falta la carga inicial y hay juegos de Steam esperando en Importar.

#### Scenario: Reconectar una cuenta ya importada
- **WHEN** el usuario desconecta su cuenta de Steam, ya importada y confirmada, y la vuelve a conectar desde Importar sin que quede nada para revisar
- **THEN** la carga inicial queda hecha, la tarjeta de Steam no muestra «Confirmá la importación para que sumemos tus juegos nuevos» y la próxima sincronización suma Celeste, que compró después

#### Scenario: Importación pendiente
- **WHEN** el usuario conectó su cuenta de Steam y todavía no confirmó Hollow Knight en Importar
- **THEN** la tarjeta de Steam dice «Confirmá la importación para que sumemos tus juegos nuevos» y la sincronización no suma juegos nuevos

### Requirement: Horas jugadas al día
Cada sincronización SHALL actualizar las horas jugadas de todas las copias de Steam.

#### Scenario: Horas nuevas
- **WHEN** el usuario jugó 3 h más a Hades desde la última sincronización
- **THEN** después de sincronizar la copia de Steam de Hades suma esas 3 h

### Requirement: Juegos nuevos de Steam
Un juego que aparece en Steam y no está en la biblioteca SHALL sumarse, salvo que el usuario lo haya sacado de la biblioteca o dejado afuera al importar, con una copia «Steam · Comprado»: en «Jugando» si se jugó en las últimas dos semanas y en «Backlog» si no. El usuario MUST ver un aviso con los juegos sumados.

#### Scenario: Compra nueva sin jugar
- **WHEN** el usuario compró Celeste en Steam y no lo abrió
- **THEN** después de sincronizar Celeste aparece en «Backlog» y ve «Sumamos 1 juego nuevo de Steam: Celeste»

#### Scenario: Compra nueva ya jugada
- **WHEN** el usuario compró un juego en Steam y lo jugó 2 h esta semana
- **THEN** el juego aparece en «Jugando»

#### Scenario: Juego que el usuario sacó
- **WHEN** el usuario sacó de su biblioteca un juego de Steam, o lo dejó afuera con «No importar» al importar, y después se sincroniza
- **THEN** el juego no se vuelve a sumar

### Requirement: No pisar lo que cambió el usuario
La sincronización MUST NOT cambiar el tipo de una copia, el estado, el puntaje ni la marca «Oculto» que haya puesto el usuario.

#### Scenario: Tipo cambiado a mano
- **WHEN** el usuario cambió su copia de Steam de Team Fortress 2 a «Gratis» y después se sincroniza
- **THEN** la copia sigue siendo «Gratis»

### Requirement: Juegos que desaparecen de Steam
Si una copia de Steam deja de aparecer en la cuenta, el sistema MUST NOT marcarla sola; SHALL avisar al usuario y ofrecer marcarla «Ya no lo tengo».

#### Scenario: Reembolso
- **WHEN** un juego que el usuario reembolsó deja de aparecer en Steam
- **THEN** ve el aviso «Elden Ring ya no aparece en tu cuenta de Steam» con la opción de marcarlo «Ya no lo tengo»

### Requirement: Falla de Steam
Si Steam no responde o devuelve un error, la sincronización MUST NOT cambiar nada y SHALL informar que no se pudo sincronizar.

#### Scenario: Steam caído
- **WHEN** Steam no responde durante la sincronización
- **THEN** la biblioteca queda igual y la tarjeta de Steam dice «No se pudo sincronizar, probamos de nuevo mañana»
