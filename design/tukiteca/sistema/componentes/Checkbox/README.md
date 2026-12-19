# Checkbox

Una casilla para elegir: los juegos que seleccionás, las tiendas de un filtro, las etiquetas que vas a agregar.

## Cómo se ve

- **Sin tildar:** borde de 2 px en `field-border` sobre `surface`, radio de 6 px. El borde pasa 3:1, para que se vea que se puede tildar.
- **Tildada:** fondo `check`, tilde `on-check` de 3 px y el borde finito `shadow-accent-ring`.
- **Deshabilitada:** borde `border` sobre `track`, cuando no hay nada para hacer («ya está en los 2»).
- **Sobre una portada:** borde `on-cover` sobre el velo `cover-check-bg`, iguales en los dos temas porque la portada puede ser de cualquier color.

## Tamaños

| Tamaño | Dónde |
|---|---|
| 20 px | Menús y ventanitas de PC |
| 22 px | Filas de las hojas del celu |
| 24 px | Filas de la lista del celu al seleccionar |
| 28 px | Arriba a la derecha de una portada al seleccionar |

## Reglas

- **La tilde dice «lo elegiste», nada más.** Nunca muestra información: cuántos juegos tienen una etiqueta va escrito a la derecha («en 1 de 2»), no como una casilla a medias.
- **Se toca toda la fila**, no solo el cuadradito: la casilla va dentro de su `label` o del botón de la fila.
- **Al seleccionar juegos, las casillas vacías se ven desde el principio**: así se entiende que se pueden elegir.
- Una casilla deshabilitada dice por qué con el texto de al lado.

## Lo que pone quien lo usa

El texto de la fila, si está tildada y si está deshabilitada.
