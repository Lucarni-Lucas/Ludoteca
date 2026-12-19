# Dialog

Una ventana encima de la pantalla, para confirmar algo o para ver una lista sin salir de donde estás.

## Cómo se ve

- **El velo:** `overlay` sobre toda la pantalla.
- **La ventana:** fondo `surface-raised`, borde `border-strong`, sombra `shadow-float`, radio `radius-lg`. En PC, centrada y de 520 px (confirmar) o 620 px (una lista); en el celu, centrada con 24 px a los costados.
- **Arriba:** el título en `section-title`. Si es una lista, va con la «×» para cerrar a la derecha (`Button` de ícono).
- **El cuerpo:** 24 px de aire. Primero lo que pasa y después la salida más suave, en `text-muted`.
- **Abajo:** los botones a la derecha en PC (`secondary` y después la acción); en el celu, uno debajo del otro y a todo el ancho, con la acción arriba.

## Dos usos

| Uso | Ejemplo | Cómo se cierra |
|---|---|---|
| **Confirmar** (`alertdialog`) | «¿Quitar 2 juegos de tu biblioteca?» | Con un botón o Esc. Tocar el velo no la cierra |
| **Ver una lista** (`dialog`) | «Juegos repetidos» | Con la «×», Esc o tocando el velo |

## Reglas

- **Una confirmación pregunta** («¿Quitar…?»), dice qué se pierde y termina con «No se puede deshacer.» cuando es así. El botón repite el verbo y la cantidad: «Quitar 2 juegos».
- **Hasta 4 nombres se listan todos; con más, los primeros 3 y «y 47 más»**, uno por renglón y cortados con «…».
- **Al abrir, el foco va al botón más seguro** («Cancelar») y queda dentro de la ventana hasta cerrarla; al cerrar, vuelve al botón que la abrió.
- Lo que se puede deshacer no lleva confirmación: lleva un `Toast` con «Deshacer».
- En el celu, si es más que una pregunta, va como `Sheet`.

## Lo que pone quien lo usa

El título, el cuerpo, los botones y si es para confirmar o para ver una lista.
