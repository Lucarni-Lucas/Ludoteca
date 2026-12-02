# Proposal

## Why

Es el problema que dio origen a Ludoteca: con juegos repartidos en muchas tiendas, se olvida dónde está cada uno y se termina comprando dos veces el mismo juego. Además, «lo jugué» se confunde con «es mío» en los juegos de suscripción o de la familia. Con la biblioteca ya cargada, ahora se puede responder bien.

## What Changes

- Buscador «¿Lo tengo?» que responde con un veredicto: «Ya lo tenés», «Prestado por tu familia», «Por suscripción», «Ya no lo tenés» o «No lo tenés».
- Un solo aviso en la biblioteca que resume los juegos que están dos veces, con «No avisar más» por juego o para todos. El aviso antes de agregar algo que ya tenés pasa a `09`, apagado por defecto.
- «Dónde comprarlo» para los juegos que no tenés: la tienda, y si querés, link, precio con su moneda y fecha en que lo viste.
- «¿Lo tengo?» también busca por los nombres alternativos de IGDB.
- La búsqueda de «Agregar juego» encuentra un juego aunque la última palabra esté a medio escribir.

## Capabilities

### New Capabilities
- `lo-tengo`: responder si el usuario ya tiene un juego y de qué forma.
- `duplicados`: detectar y avisar los juegos repetidos.
- `donde-comprarlo`: guardar dónde y a cuánto se vio un juego que el usuario no tiene.

### Modified Capabilities
- `catalogo`: la búsqueda en IGDB encuentra palabras a medio escribir y pone primero lo que empieza igual.

## Impact

- Lógica de dominio que también corre en el navegador (más adelante, sin conexión).
- Referencias de diseño: `design/Escritorio-LoTengo.dc.html`, `design/Movil-LoTengo.dc.html` y el aviso de duplicado y «dónde comprarlo» en `design/Main.dc.html`.
