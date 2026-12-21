# SegmentedControl

Un grupo de opciones que se excluyen entre sí, en una sola píldora: siempre hay una elegida.

## Cómo se ve

- **La píldora:** fondo `track`, borde `track-border`, radio `radius-pill`, 4 px de aire adentro y 2 px entre opciones.
- **Cada opción:** 36 px de alto, 14 px a los costados, texto `control`, en `text-soft`. Puede llevar un punto de 8 px con el color del grupo y un contador en `number` (12 px, más suave).
- **La elegida:** fondo `selected`, texto `on-selected` y sombra `shadow-selected`. Nunca negro ni verde.
- **En el celu**, las opciones reparten el ancho por igual y miden 40 px.

## Dónde va

| Uso | Opciones |
|---|---|
| Los grupos de estados, en PC | Todos 16 · En curso 4 · Sin empezar 2 · Terminado 7 · Dejado 3 |
| Etiquetas a varios juegos | Agregar · Quitar |

## Reglas

- **Siempre hay una opción elegida.** Para opciones que se suman entre sí, se usan chips (`Chip`).
- **Hasta cinco opciones, todas a la vista.** Si no entran, no se desliza: se usa otro control.
- **En el celu, los grupos de estados no van acá**: van dentro de Filtros, en «¿En qué estado?».
- **Los grupos de estados dicen qué grupo está abierto.** Los estados elegidos de otros grupos siguen filtrando y se ven en el renglón de abajo, después de «También», cada uno con su «×».
- Cada opción es un botón con `aria-pressed`; el grupo tiene un `aria-label` que dice qué elige.

## Lo que pone quien lo usa

Las opciones (nombre, y si van, el punto y el contador), cuál está elegida y el nombre del grupo para lectores de pantalla.
