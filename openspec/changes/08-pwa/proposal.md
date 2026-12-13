# Proposal

## Why

El caso de uso principal es consultar «¿Lo tengo?» con el celu en la mano, a veces con mala señal. Además, las notificaciones de la etapa siguiente necesitan la app instalada, sobre todo en iPhone.

## What Changes

- App instalable en el celu y en la PC (en su propia ventana), con nombre, ícono y colores de Ludoteca, y «Instalar la app» en Ajustes: un botón en Android y la PC, los pasos en iPhone.
- Lectura sin conexión de la biblioteca y «¿Lo tengo?» completos, con los últimos datos descargados. De las fichas, siempre lo que está en la biblioteca; el diario y la reseña, de las que se abrieron con conexión.
- Sin conexión, un aviso fijo arriba dice desde cuándo son los datos, y las acciones que guardan cambios se deshabilitan.
- Al volver la conexión, los datos se actualizan solos.
- Cerrar sesión borra la copia del dispositivo.
- La app pasa sola a la versión nueva al abrirla, sin cartel.

## Capabilities

### New Capabilities
- `pwa`: instalación de la app y funcionamiento sin conexión.

### Modified Capabilities
Ninguna.

## Impact

- Manifest y service worker en la app de Next.js.
- Copia local de la biblioteca en el dispositivo.
- Base para Web Push en `09-suscripciones-y-avisos`.
