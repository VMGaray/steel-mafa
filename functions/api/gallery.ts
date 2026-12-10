// GET /api/gallery: orden y URLs de las fotos administradas desde /admin.
import { json, readManifest, type Env } from "../../server/gallery";

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const manifest = await readManifest(env);
  if (!manifest) return json({ error: "Galería sin cargar." }, 404);
  return json(manifest);
};
