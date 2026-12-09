"use client";

import { useEffect, useState } from "react";
import { galleryCategories, galleryData, type GalleryCategory } from "@/data/gallery";

export type GalleryPhotos = Record<GalleryCategory, string[]>;

export function photoUrl(key: string): string {
  return `/api/img/${key}`;
}

export function manifestToPhotos(manifest: Partial<Record<GalleryCategory, string[]>>): GalleryPhotos {
  return Object.fromEntries(
    galleryCategories.map((c) => [c, (manifest[c] ?? []).map(photoUrl)])
  ) as GalleryPhotos;
}

/**
 * Fotos de la galería administrada desde /admin (Cloudflare R2).
 * Si la API no responde (por ejemplo con `npm run dev`), usa las fotos incluidas en el sitio.
 * Devuelve null mientras carga.
 */
export function useGallery(): GalleryPhotos | null {
  const [photos, setPhotos] = useState<GalleryPhotos | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/gallery", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((manifest) => {
        if (!cancelled) setPhotos(manifestToPhotos(manifest));
      })
      .catch(() => {
        if (!cancelled) setPhotos(galleryData);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return photos;
}
