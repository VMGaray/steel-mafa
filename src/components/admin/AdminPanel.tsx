"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { galleryData, galleryFilters, type GalleryCategory } from "@/data/gallery";
import { MAX_FEATURED, MAX_TITLE_LENGTH, type FeaturedItem } from "@/data/featured";
import { photoUrl } from "@/lib/useGallery";

type Manifest = Record<GalleryCategory, string[]>;

const PASSWORD_KEY = "steelmafa-admin";
const MAX_SIDE = 1920;
const QUALITY = 0.82;

const categories = galleryFilters.filter(
  (f): f is { key: GalleryCategory; label: string } => f.key !== "todo"
);

/** Achica la foto (por ej. las del celular) y la pasa a WebP antes de subirla. */
async function compress(file: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error(
      `No se pudo leer "${file.name}". Probá con una foto JPG o PNG.`
    );
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", QUALITY)
  );
  // Algunos navegadores viejos no generan WebP: en ese caso usamos JPEG.
  if (blob && blob.type === "image/webp") return blob;
  const jpeg = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", QUALITY)
  );
  if (!jpeg) throw new Error(`No se pudo procesar "${file.name}".`);
  return jpeg;
}

export default function AdminPanel() {
  const [password, setPassword] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [featured, setFeatured] = useState<FeaturedItem[]>([]);
  const [empty, setEmpty] = useState(false);
  const [titles, setTitles] = useState<Record<string, string>>({});
  const [category, setCategory] = useState<GalleryCategory>(categories[0].key);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const uploadRef = useRef<HTMLInputElement>(null);
  const replaceRef = useRef<HTMLInputElement>(null);
  const replaceKey = useRef<string | null>(null);

  const api = useCallback(
    async (
      method: string,
      body?: FormData | object,
      pw = password,
      path = "/api/admin/photos"
    ) => {
      const res = await fetch(
        method === "LOGIN" ? "/api/admin/login" : path,
        {
          method: method === "LOGIN" ? "POST" : method,
          headers: {
            Authorization: `Bearer ${pw}`,
            ...(body && !(body instanceof FormData)
              ? { "Content-Type": "application/json" }
              : {}),
          },
          body:
            body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
        }
      );
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        sessionStorage.removeItem(PASSWORD_KEY);
        setPassword(null);
      }
      if (!res.ok) throw new Error(data.error ?? `Error ${res.status}`);
      return data;
    },
    [password]
  );

  const loadFeatured = useCallback(async () => {
    const res = await fetch("/api/featured", { cache: "no-store" });
    const list: FeaturedItem[] = res.ok ? await res.json() : [];
    setFeatured(list);
    setTitles(Object.fromEntries(list.map((f) => [f.key, f.title])));
  }, []);

  const login = useCallback(
    async (pw: string) => {
      try {
        await api("LOGIN", undefined, pw);
        sessionStorage.setItem(PASSWORD_KEY, pw);
        setPassword(pw);
        setManifest(await api("GET", undefined, pw));
        const gallery = await fetch("/api/gallery", { cache: "no-store" });
        setEmpty(gallery.status === 404);
        await loadFeatured();
        setMessage(null);
      } catch (e) {
        setMessage({ text: (e as Error).message, error: true });
      }
    },
    [api, loadFeatured]
  );

  useEffect(() => {
    const saved = sessionStorage.getItem(PASSWORD_KEY);
    // Si ya entró en esta pestaña, reusa la contraseña guardada.
    if (saved) void Promise.resolve().then(() => login(saved));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function run(label: string, action: () => Promise<Manifest>, done: string) {
    setBusy(label);
    setMessage(null);
    try {
      setManifest(await action());
      setMessage({ text: done });
    } catch (e) {
      setMessage({ text: (e as Error).message, error: true });
    } finally {
      setBusy(null);
    }
  }

  async function onUpload(files: FileList | null) {
    if (!files?.length) return;
    const list = Array.from(files);
    await run(
      "Subiendo…",
      async () => {
        let latest = manifest!;
        for (const [i, file] of list.entries()) {
          setBusy(`Subiendo ${i + 1} de ${list.length}…`);
          const form = new FormData();
          form.set("category", category);
          form.set("file", await compress(file), file.name);
          latest = await api("POST", form);
        }
        return latest;
      },
      list.length === 1 ? "Foto subida." : `${list.length} fotos subidas.`
    );
    if (uploadRef.current) uploadRef.current.value = "";
  }

  async function onReplace(files: FileList | null) {
    const key = replaceKey.current;
    if (!files?.[0] || !key) return;
    const file = files[0];
    await run(
      "Cambiando foto…",
      async () => {
        const form = new FormData();
        form.set("key", key);
        form.set("file", await compress(file), file.name);
        const next = await api("PUT", form);
        await loadFeatured();
        return next;
      },
      "Foto cambiada."
    );
    if (replaceRef.current) replaceRef.current.value = "";
  }

  function onDelete(key: string) {
    if (!confirm("¿Eliminar esta foto de la galería? No se puede deshacer.")) return;
    run(
      "Eliminando…",
      async () => {
        const next = await api("DELETE", { key });
        await loadFeatured();
        return next;
      },
      "Foto eliminada."
    );
  }

  function onMove(key: string, direction: "up" | "down") {
    run("Moviendo…", () => api("PATCH", { key, direction }), "Orden actualizado.");
  }

  /** Copia a KV las fotos que ya tiene el sitio, una por una (solo la primera vez). */
  async function importCurrent() {
    const all = Object.values(galleryData).flat();
    await run(
      "Cargando…",
      async () => {
        for (const [i, src] of all.entries()) {
          setBusy(`Cargando fotos actuales: ${i + 1} de ${all.length}…`);
          const blob = await (await fetch(src)).blob();
          const form = new FormData();
          form.set("key", src.replace(/^\/gallery\//, ""));
          form.set("file", new File([blob], src.split("/").pop()!, { type: "image/webp" }));
          await api("POST", form, password, "/api/admin/import");
        }
        const next = await api("POST", { finish: true }, password, "/api/admin/import");
        setEmpty(false);
        await loadFeatured();
        return next;
      },
      "Listo: se cargaron las fotos actuales."
    );
  }

  async function saveFeatured(list: FeaturedItem[], done: string) {
    setBusy("Guardando destacados…");
    setMessage(null);
    try {
      const saved: FeaturedItem[] = await api("PUT", list, password, "/api/admin/featured");
      setFeatured(saved);
      setTitles(Object.fromEntries(saved.map((f) => [f.key, f.title])));
      setMessage({ text: done });
    } catch (e) {
      setMessage({ text: (e as Error).message, error: true });
    } finally {
      setBusy(null);
    }
  }

  function toggleFeatured(key: string) {
    if (featured.some((f) => f.key === key)) {
      saveFeatured(featured.filter((f) => f.key !== key), "Quitada de destacados.");
    } else if (featured.length >= MAX_FEATURED) {
      setMessage({ text: `Podés destacar hasta ${MAX_FEATURED} fotos.`, error: true });
    } else {
      saveFeatured([...featured, { key, title: "" }], "Agregada a destacados. Escribile un título arriba.");
    }
  }

  function moveFeatured(index: number, delta: number) {
    const list = [...featured];
    const target = index + delta;
    if (target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    saveFeatured(list, "Orden de destacados actualizado.");
  }

  function saveTitle(key: string) {
    const title = (titles[key] ?? "").trim();
    const current = featured.find((f) => f.key === key);
    if (!current || current.title === title) return;
    saveFeatured(
      featured.map((f) => (f.key === key ? { ...f, title } : f)),
      "Título guardado."
    );
  }

  if (!password || !manifest) {
    return (
      <section className="px-6 py-32">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            login(input);
          }}
          className="mx-auto flex max-w-sm flex-col gap-4 rounded-lg border border-border bg-surface p-8"
        >
          <h1 className="font-display text-3xl tracking-wide">ADMINISTRAR GALERÍA</h1>
          <label className="flex flex-col gap-2 text-sm text-muted">
            Contraseña
            <input
              type="password"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              autoComplete="current-password"
              className="rounded-md border border-border bg-background px-3 py-2 text-foreground"
              required
            />
          </label>
          <button
            type="submit"
            className="rounded-full bg-accent-orange px-5 py-2 font-medium text-white"
          >
            Entrar
          </button>
          {message && <p className="text-sm text-red-400">{message.text}</p>}
        </form>
      </section>
    );
  }

  const photos = manifest[category];

  return (
    <section className="px-6 py-28">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-display text-4xl tracking-wide">ADMINISTRAR GALERÍA</h1>
          <button
            type="button"
            onClick={() => {
              sessionStorage.removeItem(PASSWORD_KEY);
              setPassword(null);
              setManifest(null);
            }}
            className="text-sm text-muted hover:text-foreground"
          >
            Cerrar sesión
          </button>
        </div>

        {empty && (
          <div className="mb-8 rounded-lg border border-accent-orange bg-surface p-5">
            <p className="mb-3">
              La galería administrable está vacía. Por ahora la web muestra las fotos de
              siempre. Cargalas acá una sola vez para poder editarlas.
            </p>
            <button
              type="button"
              disabled={!!busy}
              onClick={importCurrent}
              className="rounded-full bg-accent-orange px-6 py-3 font-medium text-white disabled:opacity-50"
            >
              Cargar las fotos actuales
            </button>
          </div>
        )}

        {!empty && (
        <>
        <div className="mb-12 rounded-lg border border-border bg-surface p-5">
          <h2 className="font-display text-2xl tracking-wide">
            TRABAJOS DESTACADOS ({featured.length}/{MAX_FEATURED})
          </h2>
          <p className="mb-4 mt-1 text-sm text-muted">
            Aparecen en el carrusel de la página principal. Para agregar una foto, tocá
            {" "}&quot;☆ Destacar&quot; en la galería de abajo.
          </p>
          {featured.length === 0 ? (
            <p className="text-sm text-muted">Todavía no hay fotos destacadas.</p>
          ) : (
            <ol className="flex flex-col gap-3">
              {featured.map((f, i) => (
                <li key={f.key} className="flex flex-wrap items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photoUrl(f.key)}
                    alt=""
                    className="h-14 w-20 rounded object-cover"
                  />
                  <input
                    type="text"
                    value={titles[f.key] ?? ""}
                    maxLength={MAX_TITLE_LENGTH}
                    placeholder="Título (ej: Portón corredizo a medida)"
                    disabled={!!busy}
                    onChange={(e) => setTitles({ ...titles, [f.key]: e.target.value })}
                    onBlur={() => saveTitle(f.key)}
                    onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                    className="min-w-0 flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
                  />
                  <button
                    type="button"
                    disabled={!!busy || i === 0}
                    onClick={() => moveFeatured(i, -1)}
                    aria-label="Subir destacado"
                    className="rounded border border-border px-2 py-1 disabled:opacity-30"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={!!busy || i === featured.length - 1}
                    onClick={() => moveFeatured(i, 1)}
                    aria-label="Bajar destacado"
                    className="rounded border border-border px-2 py-1 disabled:opacity-30"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    disabled={!!busy}
                    onClick={() => toggleFeatured(f.key)}
                    className="rounded border border-border px-2 py-1 text-sm hover:border-accent-orange disabled:opacity-30"
                  >
                    Quitar
                  </button>
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="mb-6 flex flex-wrap gap-3">
          {categories.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => setCategory(c.key)}
              className={`rounded-full px-5 py-2 text-sm font-medium transition-colors ${
                category === c.key
                  ? "bg-accent-orange text-white"
                  : "bg-[#1a1a1a] text-muted hover:text-foreground"
              }`}
            >
              {c.label} ({manifest[c.key].length})
            </button>
          ))}
        </div>

        <div className="mb-8 flex flex-wrap items-center gap-4">
          <button
            type="button"
            disabled={!!busy}
            onClick={() => uploadRef.current?.click()}
            className="rounded-full bg-accent-orange px-6 py-3 font-medium text-white disabled:opacity-50"
          >
            + Subir fotos a {categories.find((c) => c.key === category)?.label}
          </button>
          {busy && <span className="text-sm text-muted">{busy}</span>}
          {!busy && message && (
            <span className={`text-sm ${message.error ? "text-red-400" : "text-accent-green"}`}>
              {message.text}
            </span>
          )}
        </div>

        <input
          ref={uploadRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => onUpload(e.target.files)}
        />
        <input
          ref={replaceRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => onReplace(e.target.files)}
        />

        {photos.length === 0 ? (
          <p className="py-16 text-center text-muted">No hay fotos en esta categoría.</p>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {photos.map((key, i) => (
              <div
                key={key}
                className="overflow-hidden rounded-lg border border-border bg-surface"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoUrl(key)}
                  alt=""
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover"
                />
                <div className="flex flex-wrap items-center gap-2 p-3 text-sm">
                  <button
                    type="button"
                    disabled={!!busy || i === 0}
                    onClick={() => onMove(key, "up")}
                    aria-label="Mover antes"
                    className="rounded border border-border px-2 py-1 disabled:opacity-30"
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    disabled={!!busy || i === photos.length - 1}
                    onClick={() => onMove(key, "down")}
                    aria-label="Mover después"
                    className="rounded border border-border px-2 py-1 disabled:opacity-30"
                  >
                    →
                  </button>
                  <button
                    type="button"
                    disabled={!!busy}
                    onClick={() => toggleFeatured(key)}
                    className={`rounded border px-2 py-1 disabled:opacity-30 ${
                      featured.some((f) => f.key === key)
                        ? "border-accent-orange text-accent-orange"
                        : "border-border hover:border-accent-orange"
                    }`}
                  >
                    {featured.some((f) => f.key === key) ? "★ Destacada" : "☆ Destacar"}
                  </button>
                  <button
                    type="button"
                    disabled={!!busy}
                    onClick={() => {
                      replaceKey.current = key;
                      replaceRef.current?.click();
                    }}
                    className="rounded border border-border px-2 py-1 hover:border-accent-orange disabled:opacity-30"
                  >
                    Cambiar
                  </button>
                  <button
                    type="button"
                    disabled={!!busy}
                    onClick={() => onDelete(key)}
                    className="ml-auto rounded border border-red-900 px-2 py-1 text-red-400 hover:bg-red-950 disabled:opacity-30"
                  >
                    Eliminar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
        </>
        )}
      </div>
    </section>
  );
}
