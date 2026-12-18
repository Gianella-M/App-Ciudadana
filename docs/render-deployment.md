# Despliegue en Render — Fósiles Urbanos

Arquitectura objetivo:

- **Frontend:** Render Static Site (React + Vite) → `frontend/dist`
- **Backend:** Render Web Service con Docker → `backend/Dockerfile`
- **Base de datos:** PostgreSQL externo (Neon)
- **Imágenes:** Cloudinary (obligatorio en producción; en local se usa disco)

## 1. Base de datos (Neon)

1. Crear proyecto en Neon y copiar el `DATABASE_URL` (incluir `?sslmode=require`).
2. Las migraciones se aplican solas: el contenedor ejecuta
   `npx prisma migrate deploy` antes de arrancar la API (idempotente).
3. Seed de catálogos (sin usuarios de prueba), desde la máquina local:

   ```bash
   cd backend
   DATABASE_URL=<neon-url> npx prisma migrate deploy   # por si se corre manual
   DATABASE_URL=<neon-url> npm run prisma:seed          # solo catálogos
   ```

   `seed.ts` solo crea usuarios/fósiles de prueba si `SEED_TEST_DATA=true`.
   **No** definir esa variable en producción: las cuentas de prueba usan
   `password123`.

## 2. Cloudinary

1. Crear cuenta y un "upload preset" no firmado o usar API key/secret.
2. Variables del backend: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`,
   `CLOUDINARY_API_SECRET`.
3. Sin estas variables el backend guarda en disco local (válido solo en dev).

## 3. Backend — Render Web Service (Docker)

- **Root Directory:** `backend`
- **Dockerfile Path:** `Dockerfile` (está en `backend/Dockerfile`)
- **Variables de entorno:**

  | Variable | Valor |
  |---|---|
  | `NODE_ENV` | `production` |
  | `DATABASE_URL` | URL de Neon con `sslmode=require` |
  | `JWT_SECRET` | string largo aleatorio (obligatorio) |
  | `JWT_EXPIRES_IN` | `7d` (opcional) |
  | `CORS_ORIGIN` | `https://<frontend>.onrender.com` (sin slash final) |
  | `PORT` | lo inyecta Render automáticamente |
  | `CLOUDINARY_*` | credenciales de Cloudinary |

- **Health check:** `GET /health` → `{ "status": "ok" }`
- El `CMD` del contenedor corre `prisma migrate deploy` y luego
  `node dist/app.js`. `PORT` es respetado por `src/config`.

## 4. Frontend — Render Static Site

- **Root Directory:** `frontend`
- **Build Command:** `npm run build`
- **Publish Directory:** `dist`
- **Variables de entorno:**

  | Variable | Valor |
  |---|---|
  | `VITE_API_URL` | `https://<backend>.onrender.com/api` |
  | `VITE_MAP_TILE_LAYER` | opcional (default OpenStreetMap) |

- **SPA rewrite (obligatorio):** en *Settings → Redirects/Rewrites* agregar
  `/* → /index.html` (Rewrite, no Redirect) para que React Router funcione
  en rutas internas como `/fossils/:id` o `/dashboard/expert`.

## 5. Verificación post-deploy

- `GET https://<backend>.onrender.com/health` → `{"status":"ok"}`
- Login/registro en el frontend.
- Subir un fósil con foto → la imagen debe venir de `res.cloudinary.com`.
- Mapas, dashboards por rol y observaciones de experto.

## Notas

- Cold starts del plan gratuito de Render (~50 s) son esperables.
- Las imágenes legacy servidas desde `/uploads` del backend solo existen
  en el filesystem local de desarrollo. Para migrarlas a Cloudinary usar
  el script one-off `backend/prisma/migrate-images-to-cloudinary.ts`
  (sube a Cloudinary, actualiza `imagePath`, es reanudable y no borra
  los originales). Ver sección abajo.

## Migración de imágenes locales a Cloudinary (one-off)

```bash
cd backend
DATABASE_URL=<neon-url> \
CLOUDINARY_CLOUD_NAME=... CLOUDINARY_API_KEY=... CLOUDINARY_API_SECRET=... \
npx ts-node prisma/migrate-images-to-cloudinary.ts
```

- Solo procesa `FossilImage.imagePath` que NO sean URLs absolutas.
- `public_id` = nombre de archivo → re-ejecutar sobrescribe, no duplica.
- Genera `prisma/migration-report-<timestamp>.json` con éxitos/errores.
- **Respaldo previo recomendado:** copiar `backend/src/uploads/` completo
  antes de correr el script. Los archivos locales NO se eliminan.
- Verificación: tras el reporte, `missingFile`/`errors` deben ser 0 y un
  `SELECT COUNT(*) FROM "FossilImage" WHERE "imagePath" NOT LIKE 'http%'`
  debe devolver 0.
- `.env`, credenciales y los 12 scripts locales de `backend/prisma/`
  nunca se suben a Git ni a la imagen Docker.
