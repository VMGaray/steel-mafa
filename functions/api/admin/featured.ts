// PUT /api/admin/featured (json: [{ key, title }]) -> reemplaza la lista de destacados.
// La contraseña se valida en _middleware.ts.
import {
  json,
  parseFeatured,
  readManifestOrEmpty,
  writeFeatured,
  type Env,
} from "../../../server/gallery";

export const onRequestPut: PagesFunction<Env> = async ({ request, env }) => {
  const body = await request.json().catch(() => null);
  const featured = parseFeatured(body, await readManifestOrEmpty(env));
  if (typeof featured === "string") return json({ error: featured }, 400);
  await writeFeatured(env, featured);
  return json(featured);
};
