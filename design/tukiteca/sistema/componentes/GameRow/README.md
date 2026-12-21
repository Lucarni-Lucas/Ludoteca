# GameRow

Un juego en la lista del celu: la portada chica a la izquierda y tres renglones a la derecha.

## Cómo se ve

- **`GameCover`** de 60 × 80 px, sin el puntaje encima.
- **Renglón 1:** el título (15 px, semibold, un renglón con «…») y las horas a la derecha.
- **Renglón 2:** el `StatusBadge` chico y, a la derecha, el puntaje: la estrella `score-star` y el número en `number`, con la etiqueta del puntaje si está prendida.
- **Renglón 3:** las copias, las marcas y los botoncitos, igual que en `GameCard`, con las mismas ventanitas: tocarlas no abre la ficha.
- 12 px arriba y abajo, 12 px entre la portada y el texto, y una línea `border` entre filas.
- **Al seleccionar**, una casilla de 24 px a la izquierda de la portada.

## Reglas

- La fila entera es el link a la ficha; los botoncitos tienen su propia zona táctil de 44 px.
- Mantener apretada una fila empieza la selección, salvo que el dedo se haya movido: deslizar nunca selecciona.
- Lo que no entra se corta con «…»: la fila nunca cambia de alto.

## Lo que pone quien lo usa

Lo mismo que `GameCard`.
