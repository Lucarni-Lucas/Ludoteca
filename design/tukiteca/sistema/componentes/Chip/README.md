# Chip

Una píldora que se elige o que abre un filtro: los filtros de la biblioteca, los estados de un grupo y las opciones de la hoja de filtros del celu.

## Dos usos

| Uso | Cómo se ve | Ejemplos |
|---|---|---|
| **Filtro con menú** | Con flecha; abre una ventanita con las opciones | «Tienda», «Cómo lo tenés», «Duración», «Más filtros» |
| **Opción** | Sin flecha; se prende y se apaga al tocarla | «Steam 7», «Comprado», «< 5 h», «Lo probé 1» |

## Cómo se ve

- **Sin elegir:** fondo `track`, borde `track-border`, texto `text` (`text-soft` en los filtros con menú), peso 500.
- **Elegido:** fondo `selected`, texto `on-selected`, sombra `shadow-selected`, peso 600. El mismo resaltado que el `SegmentedControl`.
- **Tamaños:** `md` 36 px con 14 px a los costados (los filtros y la hoja del celu); `sm` 32 px con 12 px (los estados de un grupo, debajo de los grupos).
- Radio `radius-pill`, texto `control`. Puede llevar un punto de 8 px con el color del estado y un contador en `number`.

## Reglas

- **Un filtro activo dice qué filtra.** Con un valor, dice cuál: «Tienda: Steam». Con varios, cuántos: «Tienda · 3».
- **Las opciones se suman entre sí** (Steam y GOG a la vez). Para elegir una sola entre varias va un `SegmentedControl` o un `Radio`.
- **Una fila de chips nunca se desliza para el costado.** En las barras de PC, lo que no entra en un renglón va a un chip «Más …» con el contador («Más estados 14 ▾»), que abre la lista con buscador. En la hoja del celu, los chips bajan de renglón.
- **Una opción sin juegos no aparece**, igual que las tiendas sin juegos.
- Cada chip es un botón: `aria-pressed` en las opciones, `aria-expanded` en los filtros con menú.

## Lo que pone quien lo usa

El texto, si abre un menú, si está elegido y, si van, el punto y el contador.
