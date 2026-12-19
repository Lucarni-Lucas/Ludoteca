# Button

El botón de Tukiteca: un verbo que dice qué hace, en seis variantes que no se mezclan.

## Variantes

| Variante | Cómo se ve | Para qué | Ejemplos |
|---|---|---|---|
| `primary` | Lima (`accent`) con texto oscuro (`on-accent`) y el borde finito `shadow-accent-ring` | **La acción principal de la pantalla. Una sola.** | «Agregar juego», «Ver 7 juegos», «Aplicar», «Agregar 1 etiqueta» |
| `secondary` | Sin fondo, con borde `border-strong` y texto `text` | La alternativa a la principal, o una acción común dentro de una ventana | «Cancelar», «Limpiar», «Ver el juego», «No avisar por ninguno» |
| `action` | Fondo `track` con borde `track-border`, como todo lo que se puede elegir | Las acciones de una barra; con flecha si abren un menú | «Cambiar estado ▾», «Etiquetas ▾», «Ocultar» |
| `action` con `tone="danger"` | Igual, con el texto en `danger` | Una acción que borra, dentro de una barra: **no borra, abre la confirmación** | «Quitar de la biblioteca» |
| `danger` | Fondo `danger` con texto `on-danger` | Solo para confirmar algo que no se puede deshacer, y dice cuántos | «Quitar 2 juegos» |
| `text` | Sin fondo ni borde; texto `text-soft`, o `accent-text` con `tone="accent"` | Acciones chicas al lado de un dato | «No avisar más», «Deshacer», «Elegir los 16» |
| `icon` | Redondo, sin fondo, ícono `text-soft` | Una acción que se entiende por el ícono. **Siempre con `aria-label`** | Ajustes, Cerrar, Seleccionar |

## Tamaños

| Tamaño | Alto | Dónde |
|---|---|---|
| `sm` | 36 px | Barras y menús en PC (selección, filtros, ventanitas) |
| `md` | 40 px | El de siempre en PC |
| `lg` | 48 px | En el celu: pies de las hojas y botones de las ventanas |
| `icon` | 44 × 44 px | En los dos |

Texto con el estilo `control` (14 px, semibold); en `lg`, 15 px. Ícono de 18 px a la izquierda del texto, a 8 px. Radio `radius-sm`. Se separan entre sí con `space-2`.

## Reglas

- **Una sola `primary` por pantalla.** Si una ventana tiene su propia acción principal, la de atrás queda tapada por el velo.
- **El texto es un verbo con su objeto**: «Agregar juego», no «Agregar»; «Quitar 2 juegos», no «Confirmar».
- **Lo que borra pide confirmación.** En la barra va como `action` con `tone="danger"`; la confirmación, como `danger`, dice cuántos («Quitar 50 juegos»). Lo que se puede deshacer (ocultar, cambiar estado, etiquetas) no pide confirmación: muestra el aviso con «Deshacer».
- **En el celu todo mide al menos 44 px** (`touch-target`). Los de 36 px son solo para las barras de PC, donde se usa el mouse.
- **Deshabilitado**: opacidad 0.4 y sin respuesta al pasar el mouse, por ejemplo «Seleccionar» sin conexión.
- **Foco**: contorno de 2 px en `focus`, a 2 px del borde.
- El verde es solo para `primary` y los textos `accent-text`; ningún otro botón va en verde.

## Lo que pone quien lo usa

El texto, el ícono (si va), si abre un menú (la flecha) y, en `icon`, el `aria-label`.
