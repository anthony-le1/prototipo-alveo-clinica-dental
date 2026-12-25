"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export function Nav({ nombre }: { nombre: string }) {
  const [pegado, setPegado] = useState(false);

  useEffect(() => {
    const alDesplazar = () => setPegado(window.scrollY > 40);
    alDesplazar();
    window.addEventListener("scroll", alDesplazar, { passive: true });
    return () => window.removeEventListener("scroll", alDesplazar);
  }, []);

  return (
    <header className={`nav${pegado ? " stuck" : ""}`}>
      <div className="wrap">
        <a className="logo" href="#inicio">
          {nombre}
        </a>
        <nav className="navl" aria-label="Secciones">
          <a href="#especialidades">Especialidades</a>
          <a href="#tarifario">Precios</a>
          <a href="#reserva">Reservar</a>
        </nav>
        <Link className="panel-link" href="/panel/acceso">
          Panel
        </Link>
      </div>
    </header>
  );
}
