# TextField

Un campo para escribir: el buscador de arriba, «Filtrar por título…» y «Etiqueta nueva…».

## Cómo se ve

- Fondo `surface`, borde de 1 px en `field-border`, radio `radius-sm`.
- **Alto:** `field-height-bar` (40 px) dentro de una barra de PC; `field-height` (44 px) en el buscador de arriba, en el celu y en las ventanas.
- **Ícono** de 18 px a la izquierda, en `text-muted`: lupa para buscar, embudo para filtrar, etiqueta para crear una.
- **Texto** en 14 px en PC y **16 px en el celu** (con menos, el iPhone hace zoom al tocar el campo). El texto de ayuda en `text-muted` termina con «…».
- **Escribiendo:** el borde pasa a 2 px en `focus`.
- **Con texto:** a la derecha, un botón redondo «×» para borrarlo, o una acción de texto («Agregar»).

## Reglas

- **Siempre tiene una etiqueta**, visible o solo para lectores de pantalla: el texto de ayuda no la reemplaza.
- El texto de ayuda es un ejemplo o un verbo: «Buscá un juego…», «Filtrar por título…».
- El buscador de arriba busca en tu biblioteca y en IGDB; «Filtrar por título…» solo achica lo que ves.

## Lo que pone quien lo usa

La etiqueta, el texto de ayuda, el ícono y, si va, la acción de la derecha.
