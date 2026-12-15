/** Un dispositivo con los avisos activados: lo que el navegador da al suscribirse (`09` design.md §10). */
export type PushDevice = Readonly<{
  endpoint: string;
  p256dh: string;
  auth: string;
}>;

/**
 * Lo que viaja cifrado hasta el service worker. `url` es una ruta de la app o la página del juego en Epic; `tag` es la
 * clave del aviso, para que el mismo aviso no se vea dos veces en el dispositivo.
 */
export type PushPayload = Readonly<{
  title: string;
  body: string;
  url: string;
  tag: string;
}>;
