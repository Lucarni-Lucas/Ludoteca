# Toast

El aviso que aparece después de una acción: dice qué pasó y, si se puede, ofrece «Deshacer».

## Cómo se ve

- Fondo `surface-raised`, borde `border-strong`, sombra `shadow-float`, radio `radius-md`.
- Una tilde en `accent-text`, el texto en 14 px, «Deshacer» como `Button` de texto con `tone="accent"` y la «×» para cerrarlo.
- **En PC**, abajo al centro, a 32 px del borde. **En el celu**, arriba de la barra de abajo, con 12 px a los costados.

## Reglas

- **Dice qué pasó, en pasado y con números**: «2 juegos pasaron a «Completado».», «Ocultaste 2 juegos.».
- **«Deshacer» va en todo lo que se puede volver atrás**: cambiar estado, poner o sacar etiquetas, ocultar. Deshacer un cambio de estado también borra lo que ese cambio anotó en el diario.
- Se va solo a los 6 segundos, salvo que el mouse o el foco estén encima. Uno por vez: el nuevo reemplaza al anterior.
- Tiene `role="status"`: los lectores de pantalla lo leen sin que se mueva el foco.
- Lo que no se puede deshacer no usa un toast para preguntar: usa un `Dialog`.

## Lo que pone quien lo usa

El texto y, si va, qué hace «Deshacer».
