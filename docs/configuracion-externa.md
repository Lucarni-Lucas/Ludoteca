# Ludoteca: configuración externa

Lo que tenés que hacer vos, fuera del código, en cada etapa: crear cuentas, sacar claves y tocar paneles web. Claude Code no puede entrar a esos paneles. Cuando una tarea lo necesite, va a frenar y te va a remitir a esta guía (está en la regla de `openspec/config.yaml`).

Revisado el 6 de noviembre de 2026. Los paneles cambian seguido: si algo no coincide, buscá la opción equivalente o preguntale a Claude.

## Reglas para las claves

- **Ninguna clave va al repo**, que es público. Van en `.env.local` en tu PC (que git ignora) y en las variables de entorno de Vercel.
- **Los nombres exactos de las variables los define `.env.example`**, que crea la tarea 1.1 de `01-base`. Esta guía dice de dónde sale cada valor; `.env.example`, con qué nombre va.
- Guardá cada clave en un gestor de contraseñas apenas la generes: varios paneles la muestran una sola vez.
- Si una clave se filtra (por ejemplo, la pegaste en un chat o en un commit), generá una nueva y borrá la vieja.

## Resumen

| Etapa | Qué hacés vos | Cuándo |
|---|---|---|
| `01-base` | Supabase, Google, Vercel y SonarQube Cloud | Supabase y Google antes del `/opsx:apply`; Vercel y SonarQube cuando llegues a las tareas 9.x |
| `02-nucleo-biblioteca` | App de Twitch para IGDB, bucket `covers` de Storage y tiempos máximos de la base | Cuando llegues a la sección 21 de las tareas |
| `03-idiomas` | Nada | — |
| `04-importacion` | Clave de Steam, privacidad del perfil y export de Playnite | Antes del `/opsx:propose`, porque el diseño necesita ver el formato real |
| `05-tiendas-y-steam` | Un secreto para el cron | Cuando lo pida la tarea |
| `06`, `07` | Nada | — |
| `08-pwa` | Nada; al final, instalar la app en el celu para probarla | Al terminar |
| `09-suscripciones-y-avisos` | Claves VAPID de las notificaciones, en `.env.local` y en Vercel; correr la migración | Cuando lo pida la tarea, y la migración antes de probar la vista previa |
| `10a-marco` | La dirección nueva `tukiteca.vercel.app` en Vercel, Supabase y Google; reinstalar la app en cada dispositivo | Cerca de la fusión del PR. Los avisos se apagan antes |

---

## Etapa 01-base

El orden importa: los pasos 1 a 6 antes de `/opsx:apply`; el 7, cuando el agente llegue a la tarea 9.3; el 8 y el 9, en la 9.4; el 10, en la 9.5.

### 1. Supabase: crear el proyecto

En [supabase.com/dashboard](https://supabase.com/dashboard), «New project»:

| Campo | Qué poner | Por qué |
|---|---|---|
| Organization | La tuya, plan Free | — |
| Project name | `ludoteca` | — |
| Database password | Generá una de **solo letras y números**, y guardala | Va dentro de la URL de conexión; con símbolos hay que codificarlos y es fuente de errores |
| Region | **South America (São Paulo)** | Es la más cercana a Argentina. **No se puede cambiar después** (habría que crear otro proyecto) |
| «Automatically expose new tables» (o «…and functions») | **Desmarcado** | La app no usa la Data API; así ninguna tabla queda accesible por ese camino |
| «Enable Data API», si aparece | **Desmarcado** | Ídem. Si no aparece, se apaga en el paso 3 |
| «Enable automatic RLS» | **Marcado** | Activa RLS en cada tabla nueva. Es el mismo «segundo cinturón» que pide el diseño de 01-base. A Ludoteca no la afecta, porque Drizzle se conecta como dueño de las tablas y el dueño no queda alcanzado por RLS |

**Si ya lo creaste con otras opciones, no pasa nada:** la Data API se apaga en el paso 3 y las migraciones activan RLS en cada tabla igual. Lo único que no se arregla es la región. Si elegiste otra, en el paso 8 poné Vercel en la misma región que Supabase.

### 2. Supabase: datos para `.env.local`

En el proyecto, botón **Connect** (arriba):

- **URL del proyecto** (`https://<ref>.supabase.co`) y **publishable key** (`sb_publishable_…`). Son públicas por diseño: el navegador las usa para el login.
- **Connection string › Transaction pooler** (puerto **6543**): la que usa la app en Vercel.
- **Connection string › Session pooler** (puerto **5432**): la que usa drizzle-kit para las migraciones.
- En las dos, reemplazá `[YOUR-PASSWORD]` por la contraseña del paso 1. El usuario tiene la forma `postgres.<ref>`: copialo tal cual del diálogo, no lo armes a mano.
- **No uses «Direct connection»:** en el plan Free es solo IPv6, y muchas conexiones de casa en Argentina son solo IPv4.
- La **secret key** (`sb_secret_…`) no hace falta en esta etapa. Si alguna vez la usás, va solo en el servidor y nunca en una variable `NEXT_PUBLIC_`.

### 3. Supabase: apagar la Data API

**Integrations › Data API**, y desactivá **«Enable Data API»**. El login con Google no la usa, así que sigue funcionando.

Para saber: desde ahí, en **Logs › Postgres** aparece cada minuto el error `3F000 schema "pg_pgrst_no_exposed_schemas" does not exist`, de a dos. Es esperado: sin esquemas expuestos, Supabase le deja a PostgREST ese nombre de relleno y cada recarga de su caché lo busca. No afecta a la app, que no pasa por PostgREST. No hay que crear ese esquema ni volver a prender la Data API para callarlo: se ignora o se filtra en la vista de logs.

### 4. Google: cliente OAuth

En [console.cloud.google.com](https://console.cloud.google.com):

1. Creá un proyecto nuevo llamado `Ludoteca`.
2. Entrá a **Google Auth Platform** (en el buscador de arriba, «Google Auth Platform» u «OAuth»).
3. **Branding:** nombre de la app `Ludoteca` y tu mail de soporte. **No subas logo:** si lo subís, Google pide verificar la marca y tarda días.
4. **Audience:** tipo **External**. Dejala en **Testing** y, en **Test users**, agregá tu Gmail. En modo Testing solo los mails de esa lista pasan la pantalla de Google: es una traba más al registro cerrado, además de la de Ludoteca.
5. **Data Access:** agregá el alcance `openid`. El mail y el perfil ya vienen incluidos.
6. **Clients › Create client:**
   - Application type: **Web application**. Nombre: `Ludoteca web`.
   - **Authorized JavaScript origins:** `http://localhost:3000`. Cuando tengas la URL de Vercel (paso 8), volvé y sumá `https://<tu-proyecto>.vercel.app`.
   - **Authorized redirect URIs:** la **Callback URL** que muestra Supabase en el paso 5 (tiene la forma `https://<ref>.supabase.co/auth/v1/callback`).
   - **Create**, y guardá el **Client ID** y el **Client secret**.

El aviso de Google sobre que los tokens de los usuarios de prueba vencen a los 7 días se refiere a las APIs de Google. No afecta tu sesión en Ludoteca, que maneja Supabase.

### 5. Supabase: activar Google

**Authentication › Sign In / Providers › Google**:

- Copiá la **Callback URL** que aparece ahí y pegala en Google (paso 4.6).
- Activá el proveedor, pegá el **Client ID** y el **Client secret** de Google y guardá.

Las credenciales de Google viven solo en Supabase: no van en `.env.local` ni en Vercel.

### 6. Supabase: URLs permitidas

**Authentication › URL Configuration**:

- **Site URL:** `http://localhost:3000` por ahora. Cuando tengas la de Vercel, cambiala por `https://<tu-proyecto>.vercel.app`.
- **Redirect URLs:**
  - `http://localhost:3000/**`
  - `https://<tu-proyecto>.vercel.app/**` (cuando la tengas)
  - `https://*-<tu-usuario-de-vercel>.vercel.app/**`, para los deploys de preview de cada PR

### 7. Migraciones, tu mail y el hook (tarea 9.3, en este orden)

1. Con la URL del **session pooler** en `.env.local`, corré `npm run db:migrate`.
2. En **SQL Editor**, insertá tu mail en la tabla `allowed_email` con el `insert` que te pase el agente. Escribilo en minúsculas.
3. **Recién después**, en **Authentication › Hooks**, agregá el hook **«Before User Created»**, elegí el tipo **SQL** (Postgres) y seleccioná la función que creó la migración. Guardá.

Si activás el hook antes de insertar tu mail, ni vos vas a poder entrar. Si pasa, desactivá el hook, insertá el mail y volvé a activarlo.

### 8. Vercel

En [vercel.com](https://vercel.com), ingresando con GitHub (plan Hobby):

1. **Add New › Project** e importá el repo `Ludoteca`. Detecta Next.js solo: no toques la configuración de build.
2. En **Environment Variables**, cargá las variables de `.env.example` con los valores reales, para **Production** y **Preview**:
   - URL del proyecto y publishable key de Supabase.
   - La URL del **transaction pooler** (6543) como conexión de la app.
   - Si `.env.example` incluye la URL del session pooler, solo hace falta en tu PC para las migraciones: no la cargues en Vercel salvo que el agente lo pida.
3. **Deploy.** Anotá la URL (`https://<tu-proyecto>.vercel.app`) y volvé a sumarla en Google (paso 4.6) y en Supabase (paso 6).
4. **Settings › Functions › Function Regions:** elegí **São Paulo (`gru1`)**, o la misma región que tenga tu proyecto de Supabase. Vercel arranca en Washington por defecto, y cada consulta a la base cruzaría el continente. El plan Hobby permite una sola región, y alcanza.
5. **Settings › Deployment Protection › Vercel Authentication: apagado.** Viene prendido para las vistas previas, y así cada pedido pasa antes por el login de Vercel, también el del service worker (`/serwist/sw.js`): el navegador no acepta un service worker que llega tras una redirección («The script resource is behind a redirect»), así que en una vista previa no andan la app instalable (`08`) ni los avisos (`09`). Apagarlo no deja la app abierta: tiene su propio login con Google y la lista de mails permitidos (paso 7).

### 9. SonarQube Cloud

1. En [sonarcloud.io](https://sonarcloud.io), **Start now** y entrá con **GitHub**.
2. Instalá la app de SonarQube Cloud en tu cuenta de GitHub. Podés limitarla al repo `Ludoteca`.
3. Creá la organización con el plan **Free**: alcanza porque el repo es público.
4. Importá `Ludoteca` y elegí **análisis automático**. Así lo define el diseño de 01-base: no hace falta workflow ni secretos en GitHub.

### 10. Prueba manual del registro cerrado (tarea 9.5)

Como Google está en modo Testing, un mail que no esté en sus Test users se frena en Google y nunca llega al hook de Supabase. Para probar el hook de verdad:

1. Sumá temporalmente un segundo Gmail tuyo a **Test users** en Google.
2. Ingresá con ese mail: tenés que ver «Esta cuenta no tiene acceso a Ludoteca», y en **Authentication › Users** de Supabase no tiene que aparecer ningún usuario nuevo.
3. Sacá ese mail de Test users.

---

## Etapa 02-nucleo-biblioteca

### Twitch, para acceder a IGDB

IGDB es de Twitch y se accede con una app registrada ahí. Es gratis para uso no comercial.

1. Entrá a [twitch.tv](https://www.twitch.tv) con tu cuenta (o creá una).
2. Activá la **verificación en dos pasos** en **Settings › Security and Privacy**. Pide un número de celular. Sin esto, Twitch no te deja registrar apps.
3. En [dev.twitch.tv/console](https://dev.twitch.tv/console), **Applications › Register Your Application**:
   - **Name:** tiene que ser único en todo Twitch, por ejemplo `ludoteca-<algo tuyo>`.
   - **OAuth Redirect URLs:** `http://localhost` (no se usa, pero es obligatorio).
   - **Category:** Application Integration.
   - **Client Type:** **Confidential**.
4. **Create**, después **Manage**: copiá el **Client ID** y tocá **New Secret** para generar el **Client Secret**.
5. Cargalos en `.env.local` y en Vercel (Production y Preview).

### Portadas subidas

Las portadas que subís se guardan en Supabase Storage.

1. En el proyecto, **Storage › New bucket**. Nombre: `covers`. Activá **Public bucket**, para que las portadas se puedan ver sin iniciar sesión en Supabase.
2. En **Project Settings › API Keys**, copiá la **secret key** (`sb_secret_…`).
3. Cargala como `SUPABASE_SECRET_KEY` en `.env.local` y en Vercel (Production y Preview). Va solo en el servidor, nunca en una variable `NEXT_PUBLIC_`.

### Tiempos máximos de la base

La app corta del lado del cliente: 5 s para conectarse y 8 s por consulta. Eso alcanza para que la pantalla avise, pero una consulta cortada puede seguir corriendo en la base. Para que la base también la corte, hace falta configurarlo en el rol: el transaction pooler (puerto 6543) descarta lo que la app manda al conectarse, así que `statement_timeout` no puede ir en el código.

1. En Supabase, **SQL Editor**, corré:

   ```sql
   alter role postgres set statement_timeout = '8s';
   alter role postgres set idle_in_transaction_session_timeout = '15s';
   ```

2. Verificalo **a través del pooler**, con la `DATABASE_URL` de `.env.local`, desde la carpeta del proyecto:

   ```bash
   node --env-file=.env.local -e "const { Client } = require('pg'); const c = new Client({ connectionString: process.env.DATABASE_URL }); c.connect().then(() => c.query('show statement_timeout')).then((r) => { console.log(r.rows[0].statement_timeout); return c.end(); })"
   ```

   Tiene que imprimir `8s`. El valor del rol vale para las sesiones nuevas: si imprime otro, puede ser una conexión que el pooler ya tenía abierta. Esperá unos minutos y repetí.

Para saber: el SQL Editor corre con el mismo rol, así que también corta sus consultas a los 8 s. Si una consulta tuya necesita más, subilo solo para esa sesión con `set statement_timeout = '60s';`. Para sacar los dos tiempos: `alter role postgres reset statement_timeout;` y `alter role postgres reset idle_in_transaction_session_timeout;`.

Twitch, Storage y los tiempos de la base se piden recién en la sección 21 de `openspec/changes/02-nucleo-biblioteca/tasks.md`: sin eso, la implementación y los tests avanzan igual, porque usan servidores falsos.

### Si la app se queda cargando

Si una pantalla con datos de la base se queda cargando (y las que no usan la base, como Suscripciones, andan), mirá qué está haciendo la base **mientras pasa**. En Supabase, **SQL Editor**, corré:

```sql
select pid, usename, application_name, state, wait_event_type, wait_event,
       now() - xact_start as transaccion_hace, now() - query_start as consulta_hace,
       left(query, 120) as consulta
from pg_stat_activity
where datname = current_database() and pid <> pg_backend_pid() and state <> 'idle'
order by xact_start nulls last;
```

- Una fila en **`idle in transaction`** con varios segundos o minutos en `transaccion_hace` es una transacción que quedó abierta y puede estar trabando al resto.
- Filas con `wait_event_type` = **`Lock`** están esperando a otra.

Sacale una captura (**sin** datos sensibles) y pasásela a Claude. Para destrabar en el momento, `select pg_terminate_backend(<pid>);` con el `pid` de la fila trabada. No cortes conexiones que no sean de la app.

---

## Etapa 03-idiomas

Nada externo.

---

## Etapa 04-importacion

Hacé esto **antes del `/opsx:propose 04-importacion`**: el diseño del importador necesita ver archivos reales.

### Clave de la Steam Web API

1. En [steamcommunity.com/dev/apikey](https://steamcommunity.com/dev/apikey), con tu cuenta de Steam. Pide una cuenta no limitada (que haya gastado al menos USD 5); con tu biblioteca, la tenés.
2. **Domain name:** la URL de Vercel sin `https://`. Es solo informativo.
3. Copiá la clave a `.env.local` y a Vercel (Production y Preview) como `STEAM_API_KEY`. Es secreta y va solo en el servidor, nunca en una variable `NEXT_PUBLIC_`. Sin ella, la app anda igual y la fuente Steam de `/import` dice que falta configurarla.

### Privacidad del perfil de Steam

En Steam, **tu perfil › Editar perfil › Privacidad**:

- **Detalles del juego:** **Público**. Si no, la API no devuelve tus juegos.
- Desmarcá **«Mantener siempre privado mi tiempo de juego total»**. Si no, las horas llegan en cero.

Tené a mano el link de tu perfil o tu SteamID64: lo vas a pegar en Ludoteca al conectar Steam.

### Playnite, para Epic y GOG

1. Bajá Playnite de [playnite.link](https://playnite.link) e instalalo (es para Windows).
2. **Add-ons** (F9) › **Libraries**: configurá **Epic Games** y **GOG** e iniciá sesión en cada una con tu cuenta. Dejá también la de **Steam**, sin iniciar sesión: así Playnite lista los juegos de Steam instalados en tu PC, y la importación detecta cuáles son de tu familia (los que tu cuenta no tiene).
3. Menú principal › **Update game library**. Esperá a que aparezcan tus 211 juegos de Epic.
4. Instalá el exportador **PlayniteLibraryExport**: de [su repo](https://github.com/Dawnflare/PlayniteLibraryExport), bajá el archivo `.pext` de la carpeta `dist`, cerrá Playnite y hacé doble clic en el `.pext`.
5. Abrí Playnite y andá a **Extensions › Playnite Library Exporter › Export library now**. Elegí JSON.

Los pasos 4 y 5 ahora también están en la app: en `/import`, el link «¿Cómo lo saco?» de la fuente Playnite abre la guía (`/import/guide/playnite`). Para IGN, la guía de `/import/guide/ign` trae el marcador que descarga `ign-export.json`.
6. Abrí el archivo y fijate que cada juego traiga la tienda (Epic, GOG) y el ID del juego en esa tienda. Es un proyecto chico: si le falta algo, avisale a Claude antes de seguir y buscamos otra forma de exportar.

### Muestras para los tests

- El archivo de Playnite **no va al repo**. Para los tests alcanza con una muestra de unos 5 juegos.
- El export de IGN está en el proyecto Ludoteca de claude.ai (`datos/ign-export.json`). Pedile a Claude una muestra de unos 5 juegos que cubra los casos raros: Beat, Quit, Backlog, sin ID de Steam y con dos estados.

---

## Etapa 05-tiendas-y-steam

### Secreto del cron

La sincronización diaria con Steam la dispara un cron de Vercel.

1. Generá una cadena al azar de **al menos 16 caracteres, solo letras y números** (sin símbolos ni espacios: viaja en un encabezado HTTP).
2. Cargala en Vercel como `CRON_SECRET`, en **Production**. Vercel la manda sola al llamar al cron, y la app rechaza cualquier llamada sin ella.

Para saber:

- Los crons **solo corren en producción**, no en los deploys de preview.
- En el plan Hobby corren una vez por día y en cualquier minuto dentro de la hora configurada. El de Steam está a las 9 UTC (6 de Argentina), en `vercel.json`.
- Vercel no reintenta un cron que falló: si un día no corre, la sincronización del día siguiente se pone al día sola, y «Sincronizar ahora» en Tiendas anda siempre.
- Si cambiás `CRON_SECRET`, vale recién desde el próximo deploy.
- Para probarlo a mano en producción: en Vercel, **Settings → Cron Jobs**, botón **Run** del cron de Steam.

---

## Etapas 06, 07 y 08

Nada externo. Al terminar la `08-pwa`, instalá la app en el celu para probarla: en Android, desde Chrome, «Instalar app»; en iPhone, desde Safari, «Agregar a inicio».

---

## Etapa 09-suscripciones-y-avisos

Los avisos llegan solo por notificación (Web Push): no hay mails, así que no hace falta ninguna cuenta nueva. Los juegos gratis de Epic salen de una dirección pública, sin cuenta ni clave.

### 1. Generar las claves VAPID

Las notificaciones se firman con un par de claves VAPID: la pública la usa el navegador para suscribirse y la privada, el servidor para mandar. Se generan una sola vez.

1. En tu PC, en la carpeta del proyecto y con la rama de la etapa (que ya trae `web-push`), corré:

   ```bash
   npx web-push generate-vapid-keys --json
   ```

2. Imprime `publicKey` y `privateKey`. Guardá las dos en tu gestor de contraseñas. **La privada es secreta.**

Si alguna vez las cambiás, todas las suscripciones de los dispositivos dejan de servir: hay que volver a activar las notificaciones en cada uno.

### 2. Cargarlas en tu `.env.local`

```bash
NEXT_PUBLIC_VAPID_PUBLIC_KEY=<la publicKey>
VAPID_PRIVATE_KEY=<la privateKey>
VAPID_SUBJECT=mailto:<tu mail>
```

`VAPID_SUBJECT` es el contacto que el protocolo pide en cada envío: un `mailto:` con un mail real tuyo (Apple rechaza uno de `localhost`). Va en una variable y no en el código porque el repo es público.

Los e2e no usan estas: definen sus propias claves de prueba y un servidor falso de notificaciones y otro de Epic, y pisan todas estas variables aunque estén en tu `.env.local`. Una corrida de los e2e en tu PC nunca manda una notificación de verdad.

### 3. Cargarlas en Vercel

En **Settings → Environment Variables**, las tres, con los mismos valores, en **Production y Preview**:

- `NEXT_PUBLIC_VAPID_PUBLIC_KEY` (no es secreta).
- `VAPID_PRIVATE_KEY`, marcada como **Sensitive**.
- `VAPID_SUBJECT`.

Tienen que ser **las mismas en Production y en Preview**: las dos comparten la base, y un dispositivo suscripto desde la vista previa solo acepta notificaciones firmadas con la misma clave. Como la pública se fija al compilar, valen desde el próximo deploy.

No hace falta cargar `WEB_PUSH_ALLOWED_HOSTS` ni `EPIC_FREE_GAMES_URL`: tienen sus valores por defecto y solo los cambian los e2e.

### 4. La migración

La etapa trae una migración que solo suma tablas, columnas y el motivo «Salió del catálogo». Corrala desde tu PC con `npm run db:migrate` antes de probar la vista previa del PR y antes de fusionarlo (el PR lo avisa).

### Para saber

- **Dos crons de avisos**, además del de Steam (que sigue a las 6): el de cobros y vencimientos a las 13 UTC (entre las 10:00 y las 10:59 de Argentina) y el de los gratis de Epic a las 17 UTC (entre las 14:00 y las 14:59), apenas Epic los cambia. Corren en algún minuto de esa hora: es la precisión del plan Hobby. Usan el mismo `CRON_SECRET` de la etapa 05; no hay que cargar nada nuevo.
- Los crons **solo corren en producción**. Para probarlos: en Vercel, **Settings → Cron Jobs**, botón **Run** de cada uno.
- **En iPhone, las notificaciones solo funcionan con la app instalada** (etapa 08) y abierta desde su ícono. En Android y en la PC andan también desde el navegador.
- Las notificaciones se activan **en cada dispositivo**, desde Ajustes › Avisos. Con «Mandar una de prueba» comprobás que las claves están bien.
- Si bloqueaste las notificaciones de Ludoteca en el navegador, se vuelven a permitir desde los ajustes del sitio en ese navegador.
- Para probar los avisos en una vista previa, **Vercel Authentication tiene que estar apagado** (etapa 01, Vercel, paso 5): si no, el service worker no se registra y «Recibir avisos en este dispositivo» termina en «El navegador no pudo preparar los avisos en este dispositivo».
- Si un aviso falla en el navegador, la consola del navegador dice por qué; si las claves VAPID están mal cargadas (con comillas o espacios, o falta alguna), lo dice el log de la función en Vercel, sin mostrar las claves.

---

## Etapa 10a-marco

La app pasa a llamarse Tukiteca y a vivir en `https://tukiteca.vercel.app`, y la dirección de hoy lleva a la nueva. En estos pasos, `<la-de-hoy>.vercel.app` es la dirección de producción que figura hoy en Vercel.

- **Es todo configuración.** El código no nombra ninguna dirección: arma las del ingreso y las de los avisos con la dirección desde la que se abre la app.
- **El orden con el PR no importa.** Conviene hacerlo cerca de la fusión de `10a`, para que el nombre y la dirección nuevos lleguen juntos. Claude no la da por hecha: te la pide al terminar las tareas.
- **No cuesta nada:** `tukiteca.vercel.app` es un subdominio gratis de Vercel. Tampoco es un dominio propio, así que los mails siguen sin volver.

Escrito el 20 de diciembre de 2026. Los pasos de Vercel no se pudieron contrastar con su documentación, porque la sesión de Claude no llega a vercel.com. Si un nombre del panel no coincide, buscá la opción equivalente (Domains, Redirect) o preguntale a Claude.

### 1. Antes: apagá los avisos en cada dispositivo

Desde la dirección de hoy, en cada dispositivo donde los prendiste: **Ajustes › Avisos › «Dejar de recibirlos acá»**.

La suscripción a los avisos queda atada a la dirección. Si no la apagás, ese dispositivo los sigue recibiendo por la dirección vieja, y cuando los prendas en la nueva te llega cada uno dos veces.

### 2. Supabase: la dirección nueva

**Authentication › URL Configuration**:

- **Redirect URLs:** sumá `https://tukiteca.vercel.app/**`. Por ahora dejá las demás: `localhost`, la de hoy y la de las vistas previas (`https://*-<tu-usuario-de-vercel>.vercel.app/**`).
- **Site URL:** cambiala por `https://tukiteca.vercel.app`.

Supabase solo devuelve al usuario a las direcciones de esa lista. Sin la nueva, ingresar desde ella termina en la Site URL.

### 3. Google: el origen nuevo

En [console.cloud.google.com](https://console.cloud.google.com), proyecto `Ludoteca`, **Google Auth Platform**:

1. **Clients › «Ludoteca web» › Authorized JavaScript origins:** sumá `https://tukiteca.vercel.app`, sin barra al final, y dejá los demás. Las **Authorized redirect URIs** no cambian: es la Callback URL de Supabase.
2. **Branding:** cambiá el nombre de la app a `Tukiteca`. **No subas logo:** Google pediría verificar la marca, y tarda días.

El proyecto y el cliente pueden seguir llamándose Ludoteca: no se ven.

### 4. Vercel: el dominio nuevo

En el proyecto de [vercel.com](https://vercel.com), **Settings › Domains › Add Domain**:

1. Escribí `tukiteca.vercel.app` y sumalo a **Production**.
2. **Si Vercel dice que no está disponible, frená y avisale a Claude:** hay que elegir otra dirección y corregir la propuesta, la spec y esta guía.
3. Abrí `https://tukiteca.vercel.app`, ingresá con Google y fijate que llegues a tus juegos.

### 5. Vercel: la de hoy lleva a la nueva

En la misma pantalla, en la fila de `<la-de-hoy>.vercel.app`: **Edit** y, en lugar de servir la app, **redirigir** a `tukiteca.vercel.app` con el código permanente (**308**). Guardá.

Para probarlo, abrí `https://<la-de-hoy>.vercel.app/check?q=hades`: tenés que terminar en `https://tukiteca.vercel.app/check?q=hades`, con el camino y la búsqueda.

Si el panel no deja redirigir la dirección de hoy, avisale a Claude: la redirección se puede hacer desde el código, mirando el dominio de cada pedido, en un PR aparte.

### 6. Después: sacá la dirección vieja de Supabase y de Google (opcional)

Con la redirección andando, nadie ingresa más por la dirección de hoy:

- en Supabase, sacá `https://<la-de-hoy>.vercel.app/**` de las Redirect URLs;
- en Google, sacá el origen viejo.

Dejá `localhost` y la de las vistas previas.

### 7. Después: en cada dispositivo

La app instalada, la sesión, los avisos y la copia sin conexión son de cada dirección. En cada celu y cada PC:

1. **Instalá Tukiteca** desde `https://tukiteca.vercel.app`:
   - en Android, desde Chrome, «Instalar app»;
   - en iPhone, desde Safari, «Compartir › Agregar a inicio»;
   - en la PC, desde Chrome o Edge.

   Desinstalá la de antes: abre la dirección vieja, que ahora redirige.
2. **Ingresá de nuevo** con Google.
3. **Prendé los avisos** en **Ajustes › Avisos** y tocá «Mandar una de prueba»: tiene que llegar «Las notificaciones de Tukiteca andan».

Además:

- La copia sin conexión se vuelve a bajar sola al abrir tus juegos con conexión.
- Las búsquedas recientes de «¿Lo tengo?» empiezan de cero.
- Si querés, borrá los datos del sitio viejo desde la configuración del navegador.

### Para saber

- **Las vistas previas** de cada PR siguen en sus direcciones de siempre (`…-<tu-usuario-de-vercel>.vercel.app`), que Supabase ya permite: probar un PR no necesita nada de esto.
- **Los crons** siguen igual: corren sobre producción, sea cual sea la dirección.
- **La clave de Steam** tiene un «Domain name», pero es solo informativo: no hace falta cambiarlo.
- **Una cuenta sin acceso** ahora ve «Esta cuenta no tiene acceso a Tukiteca.» (el paso 10 de la etapa 01 lo dice con el nombre viejo). El hook de Supabase sigue devolviendo por dentro su texto con «Ludoteca»: no se ve y no hay que tocarlo.

---

## Dónde va cada clave

| Clave | Etapa | `.env.local` | Vercel | Pública |
|---|---|---|---|---|
| URL y publishable key de Supabase | 01 | Sí | Sí | Sí, por diseño |
| URL del transaction pooler (con contraseña) | 01 | Sí | Sí | **No** |
| URL del session pooler (con contraseña) | 01 | Sí | Solo si el agente lo pide | **No** |
| Client ID y secret de Google | 01 | No | No | **No**: van solo en Supabase |
| Client ID y secret de Twitch | 02 | Sí | Sí | **No** |
| Secret key de Supabase | 02 | Sí | Sí | **No** |
| Clave de la Steam Web API | 04 | Sí | Sí | **No** |
| `CRON_SECRET` | 05 | No hace falta | Sí (Production) | **No** |
| Clave pública VAPID (`NEXT_PUBLIC_VAPID_PUBLIC_KEY`) | 09 | Sí | Sí (Production y Preview) | Sí, por diseño |
| Clave privada VAPID (`VAPID_PRIVATE_KEY`) | 09 | Sí | Sí (Production y Preview) | **No** |
| `VAPID_SUBJECT` (`mailto:` con tu mail) | 09 | Sí | Sí (Production y Preview) | **No**: tiene tu mail |

## Fuentes

- [Supabase: login con Google](https://supabase.com/docs/guides/auth/social-login/auth-google)
- [Supabase: conectarse a Postgres](https://supabase.com/docs/guides/database/connecting-to-postgres)
- [Supabase: claves de la API](https://supabase.com/docs/guides/api/api-keys)
- [Supabase: proteger la API (apagar la Data API)](https://supabase.com/docs/guides/api/securing-your-api)
- [Supabase: tablas que ya no se exponen solas (2026)](https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically)
- [Supabase: auth hooks](https://supabase.com/docs/guides/auth/auth-hooks)
- [Supabase: URLs de redirección](https://supabase.com/docs/guides/auth/redirect-urls)
- [Vercel: región de las funciones](https://vercel.com/docs/functions/configuring-functions/region)
- [Vercel: conexiones a la base con Fluid compute](https://vercel.com/guides/connection-pooling-with-functions)
- [Postgres: `pg_stat_activity`](https://www.postgresql.org/docs/current/monitoring-stats.html#MONITORING-PG-STAT-ACTIVITY-VIEW)
- [Vercel: manejo de cron jobs y `CRON_SECRET`](https://vercel.com/docs/cron-jobs/manage-cron-jobs)
- [SonarQube Cloud: empezar con GitHub](https://docs.sonarsource.com/sonarqube-cloud/getting-started/github/)
- [Generar claves de IGDB en Twitch (guía de RomM)](https://docs.romm.app/3.9.0/Getting-Started/Generate-API-Keys/)
- [Clave de la Steam API: requiere cuenta completa](https://easyadmin.readthedocs.io/en/latest/steamapikey/)
- [PlayniteLibraryExport](https://github.com/Dawnflare/PlayniteLibraryExport)
- [web-push: generar las claves VAPID](https://github.com/web-push-libs/web-push#command-line)
- [Vercel: uso y límites de los cron jobs](https://vercel.com/docs/cron-jobs/usage-and-pricing)
- [Vercel: dominios](https://vercel.com/docs/domains) (no se pudo abrir desde la sesión de Claude el 20 de diciembre de 2026)
