// Panel de fotos (la contraseña se valida en _middleware.ts):
//   GET    /api/admin/photos                 -> manifiesto actual
//   POST   /api/admin/photos  (form-data)    -> subir: category, file
//   PUT    /api/admin/photos  (form-data)    -> cambiar: key, file (mantiene la posición)
//   PATCH  /api/admin/photos  (json)         -> mover: { key, direction: "up" | "down" }
//   DELETE /api/admin/photos  (json)         -> eliminar: { key }
import {
  findPhoto,
  isCategory,
  json,
  readManifestOrEmpty,
  storeImage,
  writeManifest,
  updateFeaturedKey,
  type Env,
} from "../../../server/gallery";

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  return json(await readManifestOrEmpty(env));
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const form = await request.formData();
  const category = form.get("category");
  if (!isCategory(category)) return json({ error: "Categoría inválida." }, 400);

  const key = await storeImage(env, category, form.get("file"));
  if (key instanceof Response) return key;

  const manifest = await readManifestOrEmpty(env);
  manifest[category].unshift(key); // las fotos nuevas aparecen primero
  await writeManifest(env, manifest);
  return json(manifest, 201);
};

export const onRequestPut: PagesFunction<Env> = async ({ request, env }) => {
  const form = await request.formData();
  const oldKey = form.get("key");
  const manifest = await readManifestOrEmpty(env);
  const found = typeof oldKey === "string" ? findPhoto(manifest, oldKey) : null;
  if (!found) return json({ error: "La foto no existe." }, 404);

  const newKey = await storeImage(env, found.category, form.get("file"));
  if (newKey instanceof Response) return newKey;

  manifest[found.category][found.index] = newKey;
  await writeManifest(env, manifest);
  await updateFeaturedKey(env, oldKey as string, newKey);
  await env.GALLERY.delete(oldKey as string);
  return json(manifest);
};

export const onRequestPatch: PagesFunction<Env> = async ({ request, env }) => {
  const body = (await request.json().catch(() => ({}))) as {
    key?: unknown;
    direction?: unknown;
  };
  const manifest = await readManifestOrEmpty(env);
  const found = typeof body.key === "string" ? findPhoto(manifest, body.key) : null;
  if (!found) return json({ error: "La foto no existe." }, 404);

  const list = manifest[found.category];
  const target = body.direction === "up" ? found.index - 1 : found.index + 1;
  if (target >= 0 && target < list.length) {
    [list[found.index], list[target]] = [list[target], list[found.index]];
    await writeManifest(env, manifest);
  }
  return json(manifest);
};

export const onRequestDelete: PagesFunction<Env> = async ({ request, env }) => {
  const body = (await request.json().catch(() => ({}))) as { key?: unknown };
  const manifest = await readManifestOrEmpty(env);
  const found = typeof body.key === "string" ? findPhoto(manifest, body.key) : null;
  if (!found) return json({ error: "La foto no existe." }, 404);

  manifest[found.category].splice(found.index, 1);
  await writeManifest(env, manifest);
  await updateFeaturedKey(env, body.key as string, null);
  await env.GALLERY.delete(body.key as string);
  return json(manifest);
};
