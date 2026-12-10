// GET /api/featured: fotos y títulos de "Trabajos destacados" elegidos desde /admin.
import { json, readFeatured, type Env } from "../../server/gallery";

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const featured = await readFeatured(env);
  if (!featured) return json({ error: "Destacados sin cargar." }, 404);
  return json(featured);
};
