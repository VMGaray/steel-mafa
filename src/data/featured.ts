/** Una foto de "Trabajos destacados": clave de la foto (categoría/archivo) y su título. */
export type FeaturedItem = { key: string; title: string };

export const MAX_FEATURED = 12;
export const MAX_TITLE_LENGTH = 80;

/**
 * Destacados incluidos en el sitio. Se usan como respaldo cuando la galería
 * administrable (Workers KV, /admin) no está disponible, y para la carga inicial desde /admin.
 */
export const defaultFeatured: FeaturedItem[] = [
  { key: "portones/portones-02.webp", title: "Portón corredizo a medida" },
  { key: "estructuras/estruc-03.webp", title: "Reja protectora exterior" },
  { key: "carteleria/cartel-01.webp", title: "Cartelería para comercio" },
  { key: "estructuras/estruc-01.webp", title: "Estructura de techo" },
  { key: "otros/otros-08.webp", title: "Reja de seguridad" },
  { key: "barandas/barandas-01.webp", title: "Baranda de acero inoxidable" },
];
