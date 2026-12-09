// GET /api/img/<categoria>/<archivo>: sirve una foto guardada en R2.
import { isCategory, type Env } from "../../../server/gallery";

export const onRequestGet: PagesFunction<Env> = async ({ env, params, request }) => {
  const parts = Array.isArray(params.path) ? params.path : [params.path];
  const key = parts.join("/");
  if (parts.length !== 2 || !isCategory(parts[0])) {
    return new Response("Not found", { status: 404 });
  }

  const obj = await env.GALLERY.get(key, { onlyIf: request.headers });
  if (!obj) return new Response("Not found", { status: 404 });

  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set("etag", obj.httpEtag);
  // Las claves son únicas: una foto reemplazada recibe otra clave, así que se puede cachear para siempre.
  headers.set("Cache-Control", "public, max-age=31536000, immutable");

  if (!("body" in obj)) return new Response(null, { status: 304, headers });
  return new Response(obj.body, { headers });
};
