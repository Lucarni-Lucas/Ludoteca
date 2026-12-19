# Menu

La ventanita que abre un botón o un filtro en PC: las opciones de un filtro, el orden, cambiar estado, las etiquetas y «Más estados».

## Cómo se ve

- **Pegada a su botón**, 8 px abajo; se alinea al borde del botón que queda más cerca del centro de la pantalla.
- Fondo `surface-raised`, borde `border-strong`, sombra `shadow-float`, radio `radius-md`, 300 px de ancho (280 en las listas cortas) y 8 px de aire.
- **Un título chico** arriba, si hace falta, en 13 px semibold y `text-soft`: «Ordenar por», «Pasar 2 juegos a…».
- **Rótulos de grupo** en `label`: «EN CURSO», «DEJADO».
- **Filas** de 36–40 px con radio `radius-sm`: un `Radio`, un `Checkbox` o el punto de un estado, el texto y a la derecha un contador o un dato en `text-muted`.
- **Con más de 8 opciones**, arriba va un buscador (`TextField`) y la lista se corta abajo, sin barra a la vista.

## Reglas

- **Elegir una sola opción** (orden, cambiar estado) la aplica y cierra el menú.
- **Los filtros** se aplican al tildar, y la biblioteca se actualiza atrás; el menú se cierra tocando afuera o con Esc.
- **Lo que cambia datos de varios juegos** (las etiquetas) se confirma con un botón que dice qué hace: «Agregar 1 etiqueta».
- Con el teclado: las flechas recorren las opciones, Enter elige y Esc cierra y vuelve al botón.
- En el celu, lo mismo va como `Sheet`.

## Lo que pone quien lo usa

El botón que lo abre, el título si va, y las opciones.
