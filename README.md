# Steel Mafa

Landing de Steel Mafa (Next.js, export estático) publicada en Cloudflare Pages.

## Desarrollo

```bash
npm install
npm run dev        # http://localhost:3000 (la galería usa las fotos de public/gallery)
```

Para probar también la galería administrable y el panel `/admin` en local:

```bash
echo 'ADMIN_PASSWORD=una-clave-de-prueba' > .dev.vars
node scripts/seed-r2.mjs --local   # copia las fotos actuales a un R2 local
npm run preview                    # http://localhost:8788
```

## Galería administrable (`/admin`)

El cliente entra a `https://<dominio>/admin` con una contraseña y puede subir, cambiar,
reordenar y eliminar fotos de cada categoría. Los cambios se ven al instante, sin redeploy.

- Las fotos se guardan en el bucket R2 `steel-mafa-gallery`; el orden, en `manifest.json` dentro del bucket.
- Las Pages Functions en `functions/api/` sirven la galería (`/api/gallery`, `/api/img/...`)
  y el panel (`/api/admin/...`, protegido por `ADMIN_PASSWORD`).
- El navegador achica las fotos a 1920 px y las pasa a WebP antes de subirlas.
- Si la API no responde, la galería pública usa las fotos de `public/gallery` como respaldo.
- "Trabajos destacados" sigue usando las fotos fijas de `public/gallery`.

### Puesta en marcha (una sola vez)

```bash
npx wrangler login
npx wrangler r2 bucket create steel-mafa-gallery
npx wrangler pages secret put ADMIN_PASSWORD --project-name steel-mafa
npm run seed:r2      # copia las 46 fotos actuales al bucket
npm run deploy
```

Si el proyecto de Pages tiene otro nombre, cambiá `name` en `wrangler.toml`.
Si el binding de R2 no aparece tras el deploy, agregalo en el panel de Cloudflare:
Pages → steel-mafa → Settings → Bindings → R2 bucket, variable `GALLERY`.

## Deploy

```bash
npm run deploy     # next build && wrangler pages deploy
```
