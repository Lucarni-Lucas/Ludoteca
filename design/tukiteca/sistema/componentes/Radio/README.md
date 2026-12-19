# Radio

Un círculo para elegir una sola opción de una lista: el orden de la biblioteca y qué hacer con los ocultos.

## Cómo se ve

- **Sin elegir:** círculo de 20 px con borde de 2 px en `field-border`.
- **Elegido:** círculo `check` con un punto `on-check` de 8 px en el medio y el borde finito `shadow-accent-ring`. La fila elegida lleva además fondo `track` y texto en semibold.
- Filas de 40 px en PC y de 52 px en el celu, con el radio a la izquierda a 12 px del texto.

## Dónde va

| Uso | Opciones |
|---|---|
| Ordenar por | Agregados recientemente · Mi puntaje · Horas jugadas · Duración estimada · Título (A–Z) |
| Ocultos, en Más filtros | No mostrar · Mostrar ocultos · Solo ocultos |

## Reglas

- **Siempre hay una opción elegida**, y elegir otra la cambia al instante: no hace falta un botón «Aplicar».
- Para pocas opciones cortas a la vista de todo el tiempo va un `SegmentedControl`; el radio es para listas dentro de un menú o una hoja.
- La lista tiene `role="radiogroup"` con un `aria-label`; cada fila, `role="radio"` y `aria-checked`.

## Lo que pone quien lo usa

Las opciones, cuál está elegida y el nombre de la lista.
