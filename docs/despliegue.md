# Publicación de ALQUITRA

La versión publicada usa planes gratis: **Vercel** (dos proyectos, frontend y backend), **Supabase** (PostgreSQL) y **MongoDB Atlas** (auditoría). El uso diario de la empresa después de la defensa requiere un plan pago.

Las claves se cargan solo en los paneles y en `BACKEND/.env.produccion`, que Git ignora. No se escriben en este documento, en un chat ni en un commit.

## 1. Supabase

1. Crear un proyecto en la región **South America (São Paulo)** y guardar la contraseña de la base.
2. Desactivar la **Data API** en la configuración de API del proyecto. La app no la usa y sería otra puerta de acceso a las tablas.
3. En **Connect**, copiar los datos del **Transaction pooler** (puerto 6543): host, usuario y base. La conexión directa no sirve, porque en el plan gratis funciona solo por IPv6.
4. En la configuración de la base, descargar el certificado SSL.

## 2. MongoDB Atlas

1. Crear un cluster gratis en **São Paulo (sa-east-1)**.
2. Crear un usuario de base con permiso de lectura y escritura solo sobre `alquiler_logs`.
3. En **Network Access**, permitir `0.0.0.0/0`: Vercel no tiene direcciones fijas en el plan gratis. Por eso la contraseña tiene que ser larga y generada.
4. Copiar la dirección de conexión y agregarle el nombre de la base: `...mongodb.net/alquiler_logs`.

## 3. Crear las tablas y el primer usuario

1. Copiar `BACKEND/.env.example` como `BACKEND/.env.produccion` y completarlo con los datos anteriores, `DB_SSL=true` y una `JWT_SECRET` nueva, distinta de la local.
2. `DB_SSL_CA` lleva el contenido del certificado entre comillas dobles, con `\n` en lugar de cada salto de línea.
3. En una terminal nueva, desde `BACKEND`:

```powershell
$env:ENV_FILE = '.env.produccion'
npm run migrar
npm run datos-prueba
npm run crear-usuario
```

4. Cerrar esa terminal: mientras siga abierta, los comandos apuntan a la base publicada.

## 4. Backend en Vercel

Vercel publica primero la rama `main`. Las variables se cargan recién después de elegir la rama, para que una versión anterior no reciba las claves.

1. Importar el repositorio con el nombre `alquitra-backend` y `BACKEND` como **Root Directory**, sin variables.
2. En **Settings → Environments → Production → Branch Tracking**, elegir la rama que se publica.
3. En **Environment Variables**, pegar el contenido de `.env.produccion` solo para Production.
4. En **Deployments → Create Deployment**, publicar esa rama. **Redeploy** repite la versión anterior.
5. Abrir `https://alquitra-backend.vercel.app/api/status`: tiene que responder `ok`.

Las direcciones más largas que muestra Vercel son internas y piden iniciar sesión en Vercel.

La revisión diaria de reservas está programada a las 03:05 UTC. En el plan gratis corre en algún momento entre las 00:00 y las 00:59 de Argentina.

## 5. Frontend en Vercel

1. Importar el mismo repositorio como segundo proyecto, con `frontend` como **Root Directory**. No lleva variables. `frontend/vercel.json` ya dirige `/api` al backend.
2. Elegir la misma rama y publicarla, como en los pasos 2 y 4 del backend.
3. En el backend, cambiar `CORS_ORIGINS` por la dirección del frontend y volver a publicarlo.

## Rama que se publica

Desde el merge de la etapa 1, los dos proyectos tienen que publicar `main` (**Settings → Environments → Production → Branch Tracking**). Así, aprobar un merge publica el código nuevo.

## Cambios en las tablas

Si la versión nueva trae una migración, `npm run migrar` se corre contra Supabase **antes** del merge, con los pasos 3 y 4 de la sección 3. No se vuelven a correr `datos-prueba` ni `crear-usuario`. La etapa 2 trae la `002`: sin ella, la pantalla de trajes no funciona.

## Control después de publicar

- `/api/trajes`, `/api/clientes`, `/api/reservas` y `/api/dashboard/stats` responden 401 sin sesión.
- Login, listados, alta de una reserva, dashboard y cierre de sesión funcionan.
- Supabase pausa los proyectos gratis sin actividad: abrir la app durante la semana previa a la defensa.
