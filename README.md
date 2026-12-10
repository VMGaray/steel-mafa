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
npm run preview                    # http://localhost:8788 (KV local)
```

Después entrá a `/admin` y tocá "Cargar las fotos actuales".

## Galería administrable (`/admin`)

El cliente entra a `https://<dominio>/admin` con una contraseña y puede subir, cambiar,
reordenar y eliminar fotos de cada categoría, y elegir qué fotos van en "Trabajos destacados"
(con título y orden). Los cambios se ven al instante, sin redeploy.

- Las fotos se guardan en un namespace de **Workers KV** enlazado como `GALLERY`; el orden, en
  la clave `manifest.json`, y los destacados, en `featured.json`. Plan gratis: 1 GB y 1.000
  escrituras por día (cada foto subida usa 2). Los cambios pueden tardar hasta un minuto en verse
  en todo el mundo.
- Las Pages Functions en `functions/api/` sirven la galería (`/api/gallery`, `/api/featured`,
  `/api/img/...`) y el panel (`/api/admin/...`, protegido por `ADMIN_PASSWORD`).
- El navegador achica las fotos a 1920 px y las pasa a WebP antes de subirlas.
- Mientras KV esté vacío, la galería y los destacados usan las fotos de `public/gallery`
  (`src/data/gallery.ts` y `src/data/featured.ts`). El botón "Cargar las fotos actuales" de
  `/admin` las copia a KV la primera vez.

### Puesta en marcha (una sola vez, desde el panel de Cloudflare)

1. Storage & Databases → KV → Create namespace: `steel-mafa-gallery`.
2. Workers & Pages → steel-mafa → Settings → Bindings → Add → KV namespace:
   variable `GALLERY`, namespace `steel-mafa-gallery` (Production y Preview).
3. Settings → Variables and Secrets → Add → Secret `ADMIN_PASSWORD`.
4. Mergear el PR (Pages despliega solo desde `main`).
5. Entrar a `/admin` y tocar "Cargar las fotos actuales".
