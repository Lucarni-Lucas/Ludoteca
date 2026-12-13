# puntaje Specification

## Purpose

Permitir que el usuario puntúe cada juego de 0.0 a 10.0 con un decimal, al agregarlo o después.

## Requirements

### Requirement: Escala del puntaje
El puntaje SHALL ir de 0.0 a 10.0 con un decimal y es opcional. Un juego sin puntaje MUST distinguirse de un juego con 0.0.

#### Scenario: Juego sin puntuar
- **WHEN** un juego no tiene puntaje
- **THEN** no muestra número ni etiqueta de puntaje

#### Scenario: Puntaje cero
- **WHEN** el usuario le pone 0.0 a un juego
- **THEN** el juego muestra «0.0»

#### Scenario: Más de un decimal
- **WHEN** el usuario escribe 9.35
- **THEN** el puntaje se guarda como 9.4

### Requirement: Cómo se muestra el puntaje
El sistema SHALL mostrar el puntaje con su número y un decimal. Solo si el usuario activó «Mostrar etiqueta del puntaje» en Ajustes, el sistema SHALL mostrar al lado la etiqueta de su rango.

#### Scenario: Puntaje alto
- **WHEN** un juego tiene 9.8 y «Mostrar etiqueta del puntaje» está apagado
- **THEN** su tarjeta y su ficha muestran «9.8», sin «Excelente» ni otra etiqueta

#### Scenario: Puntaje con etiqueta
- **WHEN** un juego tiene 9.8 y «Mostrar etiqueta del puntaje» está prendido
- **THEN** su tarjeta muestra «9.8/10 · Excelente» y su ficha, «9.8 · Excelente»

### Requirement: Controles del puntaje
El sistema SHALL permitir cargar el puntaje con un número grande, una barra deslizable y botones de −0.1 y +0.1 que no pasan de 0.0 ni de 10.0.

#### Scenario: Tope superior
- **WHEN** el puntaje es 10.0 y el usuario toca +0.1
- **THEN** el puntaje sigue en 10.0

### Requirement: Puntaje al agregar
El formulario para agregar un juego, desde IGDB o a mano, SHALL permitir cargarle el puntaje con los mismos controles de la ficha. El puntaje es opcional y el formulario arranca sin puntaje.

#### Scenario: Agregar con puntaje
- **WHEN** el usuario agrega Hades desde IGDB con 9.5 de puntaje
- **THEN** Hades aparece en su biblioteca con 9.5

#### Scenario: Agregar sin tocar el puntaje
- **WHEN** el usuario agrega Outer Wilds sin tocar el puntaje
- **THEN** Outer Wilds queda sin puntaje, no con 0.0

### Requirement: Quitar el puntaje
El sistema SHALL permitir dejar un juego sin puntaje después de haberlo puntuado.

#### Scenario: Quitar
- **WHEN** el usuario quita el puntaje de un juego que tenía 7.0
- **THEN** el juego queda sin puntaje

### Requirement: Etiquetas por rango
Los rangos de las etiquetas SHALL ser fijos, y cada uno arranca con su etiqueta por defecto: 0.0–1.9 Horrible, 2.0–2.9 Muy malo, 3.0–3.9 Malo, 4.0–4.9 Flojo, 5.0–5.9 Regular, 6.0–6.9 Pasable, 7.0–7.9 Bueno, 8.0–8.9 Muy bueno, 9.0–9.9 Excelente y 10.0 Obra maestra.

#### Scenario: Obra maestra
- **WHEN** las etiquetas están prendidas y un juego tiene 10.0
- **THEN** su etiqueta es «Obra maestra»

#### Scenario: Borde de un rango
- **WHEN** las etiquetas están prendidas y un juego tiene 8.9 y otro 9.0
- **THEN** el primero dice «Muy bueno» y el segundo, «Excelente»

#### Scenario: Puntaje cero
- **WHEN** las etiquetas están prendidas y un juego tiene 0.0
- **THEN** su etiqueta es «Horrible»

### Requirement: Mostrar etiqueta del puntaje
Ajustes SHALL tener el interruptor «Mostrar etiqueta del puntaje», apagado por defecto. La elección se guarda en la cuenta del usuario y vale en todos sus dispositivos.

#### Scenario: Usuario nuevo
- **WHEN** un usuario entra por primera vez
- **THEN** el interruptor está apagado y los puntajes se ven sin etiqueta

#### Scenario: Prender las etiquetas
- **WHEN** el usuario prende «Mostrar etiqueta del puntaje»
- **THEN** la biblioteca y las fichas muestran la etiqueta junto a cada puntaje, sin recargar la página
