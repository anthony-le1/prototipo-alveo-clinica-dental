"use client";

import { useState } from "react";
import { dinero } from "@/lib/sitio/datos";

type Trat = {
  id: string | null;
  nombre: string | null;
  precio: number | null;
  duracion_min: number | null;
};
type Prof = { id: string | null; nombre: string | null };

const ROTAR = (n: number, largo: number) => (n + 1) % largo;

// Tarjeta «Agenda en línea»: cada fila cambia al tocarla y el precio se actualiza.
// Los tratamientos y precios salen del tarifario de la base.
export function Portada({
  tratamientos,
  profesionales,
}: {
  tratamientos: Trat[];
  profesionales: Prof[];
}) {
  const [t, setT] = useState(0);
  const [p, setP] = useState(0);
  const trat = tratamientos[t];
  const prof = profesionales[p];

  return (
    <section
      id="inicio"
      className="hero cov cov-a cov-bottom go"
      style={{ "--tint": "6,26,30" } as React.CSSProperties}
    >
      <div className="hero-media">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="hero-img" src="/img/hero.webp" alt="Atención odontológica en consultorio" />
        <svg
          viewBox="0 0 1600 700"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <g id="al-arch" stroke="#1E6A74" strokeWidth="1.1">
              <path d="M630 560A170 170 0 01970 560" opacity=".5" />
              <path d="M664 560A136 136 0 01936 560" opacity=".28" />
              <g opacity=".85">
                {[-78, -65, -52, -39, -26, -13, 0, 13, 26, 39, 52, 65, 78].map((g) => (
                  <rect
                    key={g}
                    x="786"
                    y="364"
                    width="28"
                    height="34"
                    rx="4"
                    transform={`rotate(${g} 800 560)`}
                  />
                ))}
              </g>
            </g>
          </defs>
          <g stroke="#1E6A74" opacity=".16">
            <path d="M0 120h1600M0 620h1600" />
            <path d="M1060 0v700" opacity=".6" />
          </g>
          <g transform="translate(260,-150)">
            <g className="al-jaw">
              <use href="#al-arch" />
            </g>
          </g>
          <g transform="translate(260,1090) scale(1,-1)">
            <g className="al-jaw">
              <use href="#al-arch" />
            </g>
          </g>
          <g fill="#B0714A">
            <circle className="al-dot" cx="1096" cy="330" r="6" />
            <circle className="al-dot b" cx="1264" cy="292" r="6" />
            <circle className="al-dot c" cx="1182" cy="548" r="6" />
          </g>
          <g className="al-scan">
            <rect x="0" y="80" width="2" height="560" fill="#1E6A74" />
          </g>
        </svg>
      </div>
      <div
        className="hero-overlay"
        aria-hidden="true"
        style={{
          background:
            "linear-gradient(180deg,rgba(6,26,30,.7) 0%,rgba(6,26,30,0) 22%),linear-gradient(0deg,rgba(6,26,30,.9) 0%,rgba(6,26,30,.45) 38%,rgba(6,26,30,0) 72%)",
        }}
      />
      <div className="wrap cv">
        <div className="cv-copy">
          <h1 className="cv-h">
            <span className="ln">
              <i style={{ "--i": 0 } as React.CSSProperties}>Una sonrisa,</i>
            </span>
            <span className="ln">
              <i style={{ "--i": 1 } as React.CSSProperties}>
                sin <b>prisa.</b>
              </i>
            </span>
          </h1>
          <p className="cv-p">Tu cita, tu doctor y tu historial en un solo lugar.</p>
        </div>
        {trat && (
          <aside className="cv-card" aria-label="Agenda en línea">
            <p className="cv-k">Tu primera visita</p>
            <h2 className="cv-t">Agenda en línea</h2>
            <div className="cv-rows">
              <button
                type="button"
                className="cv-row"
                aria-label="Cambiar tratamiento"
                onClick={() => setT(ROTAR(t, tratamientos.length))}
              >
                <span>Tratamiento</span>
                <span className="v" aria-live="polite">
                  {trat.nombre}
                </span>
              </button>
              <div className="cv-row" style={{ cursor: "default" }}>
                <span>Duración</span>
                <span className="v">{trat.duracion_min} min</span>
              </div>
              {prof && (
                <button
                  type="button"
                  className="cv-row"
                  aria-label="Cambiar profesional"
                  onClick={() => setP(ROTAR(p, profesionales.length))}
                >
                  <span>Con</span>
                  <span className="v" aria-live="polite">
                    {prof.nombre}
                  </span>
                </button>
              )}
            </div>
            <div className="cv-pr">
              <b>{dinero(trat.precio ?? 0)}</b>
              <span>por sesión</span>
            </div>
            <a className="cv-btn" href="#reserva">
              Agendar cita{" "}
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </a>
          </aside>
        )}
      </div>
    </section>
  );
}
