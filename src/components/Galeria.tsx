"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

const placeholders = [
  { id: 1, height: "h-64" },
  { id: 2, height: "h-80" },
  { id: 3, height: "h-56" },
  { id: 4, height: "h-72" },
  { id: 5, height: "h-64" },
  { id: 6, height: "h-96" },
  { id: 7, height: "h-60" },
  { id: 8, height: "h-80" },
];

function PlaceholderIcon({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1}
      className={`${className} text-muted`}
    >
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="9" cy="9" r="2" />
      <path d="m21 15-5-5L5 21" />
    </svg>
  );
}

export default function Galeria() {
  const [selected, setSelected] = useState<number | null>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setSelected(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <section id="galeria" className="px-6 py-24">
      <div className="mx-auto max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.6 }}
          className="mb-14 text-center"
        >
          <h2 className="font-display text-4xl tracking-wide text-foreground sm:text-5xl">
            GALERÍA
          </h2>
          <p className="mt-3 text-muted">
            Algunos de nuestros trabajos realizados en el Valle de Calamuchita.
          </p>
        </motion.div>

        <div className="columns-2 gap-4 sm:columns-3">
          {placeholders.map((item, i) => (
            <motion.button
              key={item.id}
              type="button"
              onClick={() => setSelected(item.id)}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.5, delay: (i % 6) * 0.08 }}
              className={`mb-4 flex w-full ${item.height} break-inside-avoid items-center justify-center rounded-lg border border-border bg-surface transition-colors hover:border-accent-orange`}
            >
              <PlaceholderIcon />
            </motion.button>
          ))}
        </div>

        <p className="mt-6 text-center text-xs text-muted">
          Espacio reservado para fotos reales de trabajos terminados.
        </p>
      </div>

      <AnimatePresence>
        {selected !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelected(null)}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-6"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="relative flex h-[70vh] w-full max-w-3xl items-center justify-center rounded-lg border border-border bg-surface"
            >
              <PlaceholderIcon className="h-20 w-20" />
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Cerrar"
                className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-foreground transition-colors hover:bg-accent-orange"
              >
                ✕
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
