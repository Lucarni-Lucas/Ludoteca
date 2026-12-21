# GameCard

Un juego en la grilla de PC: la portada y, debajo, tres renglones fijos.

## Cómo se ve

1. **`GameCover`**, con el puntaje encima. Toda la portada es el link a la ficha.
2. **El título y las horas.** El título en `body-strong`, en un solo renglón: si es largo, se corta con «…» justo antes de las horas. Las horas van con un relojito y en `number` (12 px, `text-muted`), con punto de miles: «1.024 h». Sin horas: «Sin empezar».
3. **El estado:** un `StatusBadge`, con «· 100%» si tiene la marca.
4. **Las copias:** un ícono y, con una copia, el nombre de la tienda («GOG»); con varias, cuántas («2 copias»); sin copias, «Sin copias»; si ya no tenés ninguna, «Ya no lo tenés». Al pasar el mouse o tocarlo, una ventanita dice cada tienda y cómo lo tenés («Epic Games · Gratis»). Siguen las marcas (`Mark`: «A MANO», «OCULTO») y, a la derecha, los botoncitos redondos de 28 px: el carrito (dónde comprarlo) y la «i» (por qué lo dejaste), que abren la misma clase de ventanita.

Entre la portada y el texto, 12 px; entre renglones, 8 px. Las tarjetas se separan 24 px a lo ancho y 32 px a lo alto.

## Reglas

- **Los tres renglones están siempre**, aunque estén vacíos, para que la grilla quede pareja.
- **Nada salta de renglón**: título, estado y copias se cortan con «…» antes de empujar la tarjeta.
- **Los botoncitos de 28 px tienen una zona táctil de 44 px** alrededor, y su `aria-label` dice para qué juego son: «Dónde comprar Frostpunk».
- Mantener apretada una tarjeta empieza la selección.

## Lo que pone quien lo usa

El juego (título, portada, puntaje, horas, estado, copias, marcas) y si se está seleccionando.
