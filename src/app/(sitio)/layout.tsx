import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import { connection } from "next/server";
import { cargarSitio } from "@/lib/sitio/datos";
import { Nav } from "./nav";
import { Pie } from "./pie";
import "./sitio.css";

// Tipografías del prototipo, alojadas con el sitio (sin pedirlas a Google desde el navegador)
const texto = Inter({ variable: "--fuente-texto", subsets: ["latin"] });
const titulos = Playfair_Display({ variable: "--fuente-titulos", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Alveo · Clínica dental",
  description: "Una sonrisa, sin prisa. Agenda en línea para tu clínica dental.",
};

export default async function SitioLayout({ children }: { children: React.ReactNode }) {
  // La CSP con nonce exige renderizado dinámico (ver src/proxy.ts)
  await connection();
  const { negocio, horario } = await cargarSitio();

  return (
    <html lang="es" className={`${texto.variable} ${titulos.variable}`}>
      <body>
        <Nav nombre={negocio?.nombre ?? "Alveo"} />
        {children}
        <Pie negocio={negocio} horario={horario} />
        {negocio?.whatsapp && (
          <a
            className="wa-link"
            href={`https://wa.me/${negocio.whatsapp}?text=${encodeURIComponent("Hola, quisiera agendar una cita.")}`}
            aria-label="Escribir por WhatsApp"
            target="_blank"
            rel="noopener noreferrer"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.2-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.4.6c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.8-.1 1.4z" />
            </svg>
          </a>
        )}
      </body>
    </html>
  );
}
