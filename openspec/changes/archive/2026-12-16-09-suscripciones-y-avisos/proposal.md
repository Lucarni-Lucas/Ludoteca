# Proposal

## Why

Las suscripciones se acumulan sin darse cuenta o se vencen sin aviso, y cuando terminan se pierden juegos sin registrarlo. Además, los avisos (cobros, vencimientos, juegos deseados que están gratis) son lo que hace que Ludoteca trabaje por el usuario y no solo guarde datos.

## What Changes

- Suscripciones que se renuevan (precio final con impuestos, moneda, cada cuánto se cobran y próximo cobro) y suscripciones que no se renuevan (fecha de vencimiento).
- Total por mes en cada moneda, sin convertir; las anuales suman su precio dividido 12; las que no se renuevan no suman.
- Vincular las copias de tipo Suscripción a su suscripción, de a una o de a varias con «Vincular juegos».
- Terminar una suscripción marca como «Ya no lo tengo» las copias que dependían de ella y la pasa al historial. «Ya no lo tengo» suma el motivo «Salió del catálogo».
- Avisos por notificación, configurables en Ajustes › Avisos y activados en cada dispositivo: antes de cobros (con el precio) y vencimientos, a la mañana de Argentina.
- Aviso cuando un juego de «Quiero jugarlo» o «Backlog» está gratis en Epic, con hasta cuándo y el link.
- Sin mails por ahora (ver Impact).

## Capabilities

### New Capabilities
- `suscripciones`: registrar suscripciones, sus totales por moneda, sus juegos y su fin.
- `avisos`: configuración y envío de avisos por notificación.

### Modified Capabilities
- `copias`: el motivo «Salió del catálogo» en «Ya no lo tengo».

## Fuera de alcance

- Mails (ver Impact).
- Convertir monedas entre sí y seguir precios solos: «Bajadas de precio» queda como «Próximamente».
- Borrar una suscripción: se edita o se termina, y una terminada queda en «Terminadas».

## Impact

- Cron diario de Vercel cerca de las 10 h de Argentina y Web Push (VAPID).
- Sin mails: Resend gratis sin un dominio propio solo puede mandar a la casilla de su propia cuenta, y un dominio cuesta plata. Los avisos por mail vuelven en un cambio aparte cuando haya dominio propio (ver `10-rediseno`).
- Endpoint público, no oficial, de los gratis de Epic: hay que confirmarlo con `/opsx:explore` al arrancar el cambio.
- Los tests usan servidores falsos para Web Push y Epic, y los e2e nunca usan claves reales, tampoco con el `.env.local` de la PC.
- Usa la app instalable (`08-pwa`).
- Referencias de diseño: `design/Escritorio-Suscripciones.dc.html` y `design/Movil-Suscripciones.dc.html`; la sección de avisos de `design/Escritorio-Tiendas.dc.html` como referencia visual de Ajustes › Avisos.
