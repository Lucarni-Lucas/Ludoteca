# Notice

Un aviso que se queda en la pantalla mientras dura la situación: juegos repetidos, sin conexión.

## Dos formas

| Forma | Cómo se ve | Ejemplo |
|---|---|---|
| **En el contenido** | Una tarjeta `surface` con borde `border-strong`, un ícono de alerta sobre `warning-bg`, el texto en 15 px semibold y un botón con borde `warning` | «2 juegos están dos veces en tu biblioteca» · «Ver cuáles» |
| **Franja de arriba** | A todo el ancho, fondo `warning-bg`, ícono `warning` y texto en 13 px | «Sin conexión · Datos de hace 2 h. Para guardar cambios necesitás conexión.» |

## Reglas

- **En el celu, el aviso del contenido entra en un renglón**: «2 juegos repetidos» · «Ver cuáles». El detalle va en una `Sheet`; en PC, en un `Dialog`.
- **La franja de arriba no se cierra**: se va sola cuando vuelve la conexión.
- **Un solo aviso del contenido por pantalla**, arriba de la grilla o la lista.
- Los errores usan los colores `danger` y el título «Game over… por ahora», con «Reintentar».

## Lo que pone quien lo usa

El texto y, si va, la acción.
