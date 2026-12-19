# Sheet

La hoja del celu: sube desde abajo para filtrar, ordenar, elegir un estado o ver una lista.

## Cómo se ve

- **El velo:** `overlay` detrás.
- **La hoja:** fondo `surface`, borde de arriba `border-strong`, radio `radius-lg` en las dos esquinas de arriba.
- **La manija:** 40 × 4 px en `border-strong`, centrada arriba: se puede arrastrar para abajo para cerrarla.
- **Arriba:** el título en `section-title` y la «×» a la derecha.
- **El contenido:** con 20 px a los costados. Si no entra, se desliza para abajo **sin barra a la vista**: lo cortado en el borde avisa que hay más.
- **Abajo (si hay acciones):** fijo, con una línea `border` arriba y los botones grandes (`lg`): la principal ocupa el resto del ancho («Ver 7 juegos», «Agregar 1 etiqueta»).

## Alto

| Hoja | Alto |
|---|---|
| Filtros | Hasta debajo de la barra de arriba, para que se vea dónde estás |
| Ordenar, cambiar estado, etiquetas, juegos repetidos | Lo que ocupe su contenido |

## Reglas

- **Se cierra** con la «×», tocando el velo, arrastrando la manija o con el botón de volver del celu.
- **El botón principal dice qué va a pasar**, con números: «Ver 7 juegos».
- En PC, lo mismo va como `Menu` (al lado del botón que lo abre) o como `Dialog`.

## Lo que pone quien lo usa

El título, el contenido y, si van, las acciones de abajo.
