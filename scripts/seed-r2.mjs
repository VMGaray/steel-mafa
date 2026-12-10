// Copia las fotos actuales de public/gallery al bucket R2 y crea el manifest.json.
// Se corre UNA sola vez, antes del primer deploy con la galería administrable:
//   node scripts/seed-r2.mjs            (bucket real en Cloudflare)
//   node scripts/seed-r2.mjs --local    (bucket local para `wrangler pages dev`)
// Ojo: reemplaza el orden (manifest.json) y los destacados (featured.json) que haya en el bucket.
import { execFileSync } from "node:child_process";
import { readdirSync, writeFileSync, mkdtempSync } from "node:fs";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";

const BUCKET = "steel-mafa-gallery";
const CATEGORIES = ["carteleria", "portones", "barandas", "estructuras", "puertas", "otros"];
const target = process.argv.includes("--local") ? "--local" : "--remote";

function put(key, file, contentType) {
  execFileSync(
    "npx",
    ["wrangler", "r2", "object", "put", `${BUCKET}/${key}`, "--file", file, "--content-type", contentType, target],
    { stdio: ["ignore", "ignore", "inherit"] }
  );
}

const manifest = {};
for (const category of CATEGORIES) {
  const dir = join("public", "gallery", category);
  const files = readdirSync(dir).filter((f) => f.endsWith(".webp")).sort();
  manifest[category] = [];
  for (const file of files) {
    const key = `${category}/${file}`;
    console.log(`Subiendo ${key}`);
    put(key, join(dir, file), "image/webp");
    manifest[category].push(key);
  }
}

const manifestFile = join(mkdtempSync(join(tmpdir(), "seed-")), "manifest.json");
writeFileSync(manifestFile, JSON.stringify(manifest));
put("manifest.json", manifestFile, "application/json");

// Mismos destacados que src/data/featured.ts (defaultFeatured).
const featured = [
  { key: "portones/portones-02.webp", title: "Portón corredizo a medida" },
  { key: "estructuras/estruc-03.webp", title: "Reja protectora exterior" },
  { key: "carteleria/cartel-01.webp", title: "Cartelería para comercio" },
  { key: "estructuras/estruc-01.webp", title: "Estructura de techo" },
  { key: "otros/otros-08.webp", title: "Reja de seguridad" },
  { key: "barandas/barandas-01.webp", title: "Baranda de acero inoxidable" },
];
const featuredFile = join(dirname(manifestFile), "featured.json");
writeFileSync(featuredFile, JSON.stringify(featured));
put("featured.json", featuredFile, "application/json");
console.log("Listo: galería cargada en R2.");
