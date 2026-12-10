// Lógica compartida por las Pages Functions de la galería (corre en Cloudflare, no en Next).
import { galleryCategories, type GalleryCategory } from "../src/data/gallery";
import { MAX_FEATURED, MAX_TITLE_LENGTH, type FeaturedItem } from "../src/data/featured";

export interface Env {
  GALLERY: R2Bucket;
  ADMIN_PASSWORD?: string;
}

/** Orden de las fotos por categoría: claves de objetos en R2. */
export type Manifest = Record<GalleryCategory, string[]>;

const MANIFEST_KEY = "manifest.json";
const FEATURED_KEY = "featured.json";
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

const EXTENSIONS: Record<string, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/avif": "avif",
};

export function isCategory(value: unknown): value is GalleryCategory {
  return (
    typeof value === "string" &&
    (galleryCategories as readonly string[]).includes(value)
  );
}

function emptyManifest(): Manifest {
  return Object.fromEntries(galleryCategories.map((c) => [c, []])) as unknown as Manifest;
}

/** Devuelve null si todavía no se cargó ninguna galería en R2. */
export async function readManifest(env: Env): Promise<Manifest | null> {
  const obj = await env.GALLERY.get(MANIFEST_KEY);
  if (!obj) return null;
  const data = (await obj.json()) as Partial<Manifest>;
  const manifest = emptyManifest();
  for (const c of galleryCategories) {
    if (Array.isArray(data[c])) manifest[c] = data[c]!.filter((k) => typeof k === "string");
  }
  return manifest;
}

export async function readManifestOrEmpty(env: Env): Promise<Manifest> {
  return (await readManifest(env)) ?? emptyManifest();
}

export async function writeManifest(env: Env, manifest: Manifest): Promise<void> {
  await env.GALLERY.put(MANIFEST_KEY, JSON.stringify(manifest), {
    httpMetadata: { contentType: "application/json" },
  });
}

/** Devuelve null si todavía no se eligieron destacados en R2. */
export async function readFeatured(env: Env): Promise<FeaturedItem[] | null> {
  const obj = await env.GALLERY.get(FEATURED_KEY);
  if (!obj) return null;
  const data = await obj.json().catch(() => null);
  return Array.isArray(data) ? data.filter(isFeaturedItem) : [];
}

export async function writeFeatured(env: Env, featured: FeaturedItem[]): Promise<void> {
  await env.GALLERY.put(FEATURED_KEY, JSON.stringify(featured), {
    httpMetadata: { contentType: "application/json" },
  });
}

function isFeaturedItem(value: unknown): value is FeaturedItem {
  const v = value as FeaturedItem;
  return typeof v?.key === "string" && typeof v?.title === "string";
}

/** Valida la lista que manda el panel: fotos existentes, sin repetir, títulos cortos. */
export function parseFeatured(
  body: unknown,
  manifest: Manifest
): FeaturedItem[] | string {
  if (!Array.isArray(body)) return "Lista de destacados inválida.";
  if (body.length > MAX_FEATURED) return `Podés destacar hasta ${MAX_FEATURED} fotos.`;
  const seen = new Set<string>();
  const list: FeaturedItem[] = [];
  for (const item of body) {
    if (!isFeaturedItem(item)) return "Lista de destacados inválida.";
    if (!findPhoto(manifest, item.key)) return "Una de las fotos destacadas ya no existe.";
    if (seen.has(item.key)) continue;
    seen.add(item.key);
    list.push({ key: item.key, title: item.title.trim().slice(0, MAX_TITLE_LENGTH) });
  }
  return list;
}

/** Mantiene los destacados al día cuando se cambia (newKey) o elimina (null) una foto. */
export async function updateFeaturedKey(
  env: Env,
  oldKey: string,
  newKey: string | null
): Promise<void> {
  const featured = await readFeatured(env);
  if (!featured?.some((f) => f.key === oldKey)) return;
  await writeFeatured(
    env,
    newKey
      ? featured.map((f) => (f.key === oldKey ? { ...f, key: newKey } : f))
      : featured.filter((f) => f.key !== oldKey)
  );
}

export function findPhoto(
  manifest: Manifest,
  key: string
): { category: GalleryCategory; index: number } | null {
  for (const category of galleryCategories) {
    const index = manifest[category].indexOf(key);
    if (index !== -1) return { category, index };
  }
  return null;
}

/** Valida el archivo subido y lo guarda en R2 con una clave nueva y única. */
export async function storeImage(
  env: Env,
  category: GalleryCategory,
  file: unknown
): Promise<string | Response> {
  if (!(file instanceof File)) return json({ error: "Falta el archivo." }, 400);
  const ext = EXTENSIONS[file.type];
  if (!ext) return json({ error: "Formato no permitido. Usá JPG, PNG o WebP." }, 400);
  if (file.size > MAX_UPLOAD_BYTES) return json({ error: "La foto supera los 10 MB." }, 400);

  const key = `${category}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  await env.GALLERY.put(key, file.stream(), {
    httpMetadata: { contentType: file.type },
  });
  return key;
}

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

async function sha256(text: string): Promise<Uint8Array> {
  return new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))
  );
}

/** Compara la contraseña del header Authorization con ADMIN_PASSWORD sin filtrar tiempos. */
export async function isAuthorized(request: Request, env: Env): Promise<boolean> {
  const expected = env.ADMIN_PASSWORD;
  if (!expected) return false;
  const header = request.headers.get("Authorization") ?? "";
  const given = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!given) return false;
  const [a, b] = await Promise.all([sha256(given), sha256(expected)]);
  return crypto.subtle.timingSafeEqual(a, b);
}

export function unauthorized(): Response {
  return json({ error: "Contraseña incorrecta." }, 401);
}
