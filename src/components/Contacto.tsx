"use client";

import { motion } from "framer-motion";
import WhatsappButton from "./WhatsappButton";

const LAT = -31.912181425724494;
const LNG = -64.53437854232769;
const MAPS_LINK = `https://www.google.com/maps/search/?api=1&query=${LAT},${LNG}`;

export default function Contacto() {
  return (
    <section id="contacto" className="bg-[rgba(17,17,17,0.85)] px-6 py-24">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.6 }}
        className="mx-auto flex max-w-4xl flex-col items-center gap-8 rounded-lg border border-border bg-surface p-10 text-center"
      >
        <h2 className="font-display text-4xl tracking-wide text-foreground sm:text-5xl">
          CONTACTO
        </h2>
        <p className="text-muted sm:text-lg">
          Contanos tu proyecto y te respondemos a la brevedad.
        </p>

        <WhatsappButton variant="green" className="text-lg">
          Escribinos: 3546 500950
        </WhatsappButton>

        <div className="flex flex-col gap-2 text-foreground">
          <p>
            <span className="text-muted">Instagram:</span>{" "}
            <a
              href="https://instagram.com/steelmafa"
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent-orange transition-colors hover:text-accent-orange/80"
            >
              @steelmafa
            </a>
          </p>
          <p>
            <span className="text-muted">Dirección:</span>{" "}
            <a
              href={MAPS_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-accent-orange"
            >
              San Luis 512, Villa Ciudad Parque
            </a>
          </p>
          <p className="text-muted">
            Zona de trabajo: Valle de Calamuchita y alrededores
          </p>
        </div>

        <div className="w-full overflow-hidden rounded-lg border border-border">
          <iframe
            title="Ubicación de Steel Mafa"
            src={`https://maps.google.com/maps?q=${LAT},${LNG}&z=16&output=embed`}
            className="h-72 w-full sm:h-80"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </div>
        <a
          href={MAPS_LINK}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm text-accent-orange transition-colors hover:text-accent-orange/80"
        >
          Abrir en Google Maps →
        </a>
      </motion.div>
    </section>
  );
}
