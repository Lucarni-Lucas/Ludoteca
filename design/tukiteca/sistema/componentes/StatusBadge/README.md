# StatusBadge

La etiqueta del estado de un juego: un punto y el nombre del estado, en el color de su grupo.

## Cómo se ve

Una píldora (`radius-pill`) con el texto en `status-*` sobre su fondo suave `status-*-bg`, un punto de 6 px del mismo color y el estilo de texto `badge` (12 px, semibold).

| Estado | Grupo | Colores |
|---|---|---|
| Jugando | En curso | `status-playing` · `status-playing-bg` |
| En pausa | En curso | `status-paused` · `status-paused-bg` |
| Quiero jugarlo | Sin empezar | `status-wish` · `status-wish-bg` |
| Backlog | Sin empezar | `status-backlog` · `status-backlog-bg` |
| Completado, Jugado | Terminado | `status-finished` · `status-finished-bg` |
| Abandonado | Dejado | `status-dropped` · `status-dropped-bg` |
| Lo probé | Dejado | `status-tried` · `status-tried-bg` |

## Tamaños

| Tamaño | Alto | Dónde |
|---|---|---|
| `md` | 24 px, con 10 px a los costados | Las tarjetas de PC, la ficha |
| `sm` | 22 px, con 9 px a los costados | Las filas del celu |

## Reglas

- **Siempre lleva el nombre escrito**: el color nunca es lo único que dice el estado.
- **El nombre es el que eligió el usuario**: si renombró «Abandonado» a «Lo dejé», dice «Lo dejé».
- **Los estados que crea el usuario** toman el color de su grupo: lima en En curso (`status-playing`), gris en Sin empezar (`status-backlog`), celeste en Terminado (`status-finished`) y rojo en Dejado (`status-dropped`). Los colores propios de «Quiero jugarlo» (naranja) y «Lo probé» (lila) no pasan a los estados nuevos.
- **La marca 100%** va dentro de la misma etiqueta, después de un punto medio: «Completado · 100%».
- **Un nombre largo se corta con «…»** y nunca empuja a otra línea; el nombre completo queda en `title`.
- No es un botón: no se toca. Para cambiar el estado se usa la ficha o la selección.

## Lo que pone quien lo usa

El estado (`status`), el nombre si es uno propio (`label`) y si lleva la marca 100% (`hundred`).
