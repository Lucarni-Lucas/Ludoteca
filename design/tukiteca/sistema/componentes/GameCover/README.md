# GameCover

La portada de un juego en 3:4: la imagen real si hay, y si no, un bloque de color con las iniciales.

## Cómo se ve

- **Con imagen:** la imagen llena el bloque (`object-fit: cover`). Radio `radius-md` en la grilla de PC, `radius-sm` en las filas del celu.
- **Sin imagen:** fondo `cover-N-bg` con las iniciales en `cover-N-fg`, en Bricolage Grotesque, centradas. `N` va de 0 a 5 y **sale del título** (siempre el mismo tono para el mismo juego); las iniciales son las de las dos primeras palabras, sin «de», «la», «the»…
- **Si no lo tenés** («Quiero jugarlo» sin copias): borde punteado de 2 px en `border-strong` y las iniciales a media opacidad.
- **El puntaje** va abajo a la izquierda: una píldora `cover-overlay` con la estrella `score-star` y el número en `on-cover` (`number`, 13 px). Con «Etiquetas del puntaje» prendido en Ajustes, sigue la etiqueta: «· Obra maestra».
- **Al seleccionar:** casilla de 28 px arriba a la derecha (`Checkbox` sobre portada) y, si está elegida, un marco de 3 px en `focus` a 3 px del borde.
- **Oculto:** la portada a 0.55 de opacidad (y la marca «OCULTO» en la tarjeta).

## Tamaños

| Dónde | Tamaño |
|---|---|
| Grilla de PC | El ancho de la columna (188 px o más), alto 4/3 |
| Filas del celu | 60 × 80 px |
| Sugerencias del buscador y ventanas | 40 × 53 px y 44 × 59 px |

## Reglas

- **Sin texto encima de la portada** salvo el puntaje: el título va debajo.
- Las iniciales son decorativas (`aria-hidden`); el nombre del juego lo dice el link o el texto de al lado.
- Si la imagen falla al cargar, se muestran las iniciales.

## Lo que pone quien lo usa

El título, la imagen si hay, el puntaje, si lo tenés, si está oculto y si se está seleccionando.
