"use client";

import { useEffect, useState } from "react";
import { galleryCategories, galleryData, type GalleryCategory } from "@/data/gallery";
import { defaultFeatured, type FeaturedItem } from "@/data/featured";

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
 * Fotos de la galería administrada desde /admin (Cloudflare Workers KV).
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

/** URL de una foto de los destacados de respaldo (incluidas en public/gallery). */
export function staticPhotoUrl(key: string): string {
  return `/gallery/${key}`;
}

export type FeaturedPhoto = { src: string; title: string };

/**
 * Fotos de "Trabajos destacados" elegidas desde /admin.
 * Si la API no responde, usa los destacados incluidos en el sitio. Devuelve null mientras carga.
 */
export function useFeatured(): FeaturedPhoto[] | null {
  const [featured, setFeatured] = useState<FeaturedPhoto[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/featured", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((items: FeaturedItem[]) => {
        if (!cancelled)
          setFeatured(items.map((f) => ({ src: photoUrl(f.key), title: f.title })));
      })
      .catch(() => {
        if (!cancelled)
          setFeatured(
            defaultFeatured.map((f) => ({ src: staticPhotoUrl(f.key), title: f.title }))
          );
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return featured;
}
