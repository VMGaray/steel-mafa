// Carga inicial: copia a KV las fotos incluidas en el sitio (public/gallery), una por pedido.
// El panel la usa cuando la galería todavía está vacía, así no hace falta la terminal.
//   POST /api/admin/import (form-data: key, file) -> guarda una foto con su clave original
//   POST /api/admin/import (json: { finish: true }) -> crea manifest.json y featured.json
// La contraseña se valida en _middleware.ts. Si la galería ya existe, no hace nada.
import { galleryData } from "../../../src/data/gallery";
import { defaultFeatured } from "../../../src/data/featured";
import {
  EXTENSIONS,
  json,
  putPhoto,
  readManifest,
  writeFeatured,
  writeManifest,
  type Env,
  type Manifest,
} from "../../../server/gallery";

/** Claves de las fotos incluidas en el sitio: "categoria/archivo.webp". */
const defaultManifest = Object.fromEntries(
  Object.entries(galleryData).map(([category, srcs]) => [
    category,
    srcs.map((src) => src.replace(/^\/gallery\//, "")),
  ])
) as Manifest;
const defaultKeys = new Set(Object.values(defaultManifest).flat());

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (await readManifest(env)) {
    return json({ error: "La galería ya estaba cargada." }, 409);
  }

  if (request.headers.get("Content-Type")?.includes("application/json")) {
    await writeManifest(env, defaultManifest);
    if ((await env.GALLERY.get("featured.json")) === null) {
      await writeFeatured(env, defaultFeatured);
    }
    return json(defaultManifest);
  }

  const form = await request.formData();
  const key = form.get("key");
  const file = form.get("file");
  if (typeof key !== "string" || !defaultKeys.has(key)) {
    return json({ error: "Foto desconocida." }, 400);
  }
  if (!(file instanceof File) || !EXTENSIONS[file.type]) {
    return json({ error: "Archivo inválido." }, 400);
  }
  await putPhoto(env, key, file);
  return json({ ok: true });
};
