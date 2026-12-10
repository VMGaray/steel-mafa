// GET /api/img/<categoria>/<archivo>: sirve una foto guardada en Workers KV.
import { isCategory, type Env, type PhotoMetadata } from "../../../server/gallery";

export const onRequestGet: PagesFunction<Env> = async ({ env, params }) => {
  const parts = Array.isArray(params.path) ? params.path : [params.path];
  const key = parts.join("/");
  if (parts.length !== 2 || !isCategory(parts[0])) {
    return new Response("Not found", { status: 404 });
  }

  // cacheTtl: el borde de Cloudflare guarda la foto una hora y evita lecturas repetidas de KV.
  const { value, metadata } = await env.GALLERY.getWithMetadata<PhotoMetadata>(key, {
    type: "stream",
    cacheTtl: 3600,
  });
  if (!value) return new Response("Not found", { status: 404 });

  return new Response(value, {
    headers: {
      "Content-Type": metadata?.contentType ?? "application/octet-stream",
      // Las claves son únicas: una foto reemplazada recibe otra clave, así que se puede cachear para siempre.
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
};
