"use client";

import { useState, useTransition } from "react";
import { dinero } from "@/lib/sitio/datos";
import { horasDisponibles, reservarCita } from "./actions";

type Trat = {
  id: string | null;
  nombre: string | null;
  descripcion: string | null;
  precio: number | null;
  duracion_min: number | null;
};

const ZONA = "America/Guayaquil";

function fechaIso(d: Date) {
  return d.toLocaleDateString("en-CA", { timeZone: ZONA }); // AAAA-MM-DD
}

function hora(iso: string) {
  return new Date(iso).toLocaleTimeString("es-EC", {
    timeZone: ZONA,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function Reserva({ tratamientos }: { tratamientos: Trat[] }) {
  const [paso, setPaso] = useState(1);
  const [trat, setTrat] = useState<Trat | null>(null);
  const [fecha, setFecha] = useState("");
  const [horas, setHoras] = useState<string[] | null>(null);
  const [inicio, setInicio] = useState<string | null>(null);
  const [nombre, setNombre] = useState("");
  const [celular, setCelular] = useState("");
  const [acepta, setAcepta] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendiente, iniciarTransicion] = useTransition();

  const [manana] = useState(() => fechaIso(new Date(Date.now() + 86_400_000)));
  const [maximo] = useState(() => fechaIso(new Date(Date.now() + 60 * 86_400_000)));

  function elegirFecha(valor: string) {
    setFecha(valor);
    setHoras(null);
    setError(null);
    if (!trat?.id || !valor) return;
    iniciarTransicion(async () => {
      const r = await horasDisponibles(trat.id as string, valor);
      if ("error" in r) setError(r.error);
      else setHoras(r.horas);
    });
  }

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    iniciarTransicion(async () => {
      const r = await reservarCita({
        nombre,
        celular,
        tratamientoId: trat?.id as string,
        inicio: inicio as string,
        acepta: acepta as true,
      });
      if ("error" in r) {
        setError(r.error);
        // Si el horario se ocupó, volvemos a elegir
        setInicio(null);
        setPaso(2);
        elegirFecha(fecha);
      } else setPaso(4);
    });
  }

  function reiniciar() {
    setPaso(1);
    setTrat(null);
    setFecha("");
    setHoras(null);
    setInicio(null);
    setNombre("");
    setCelular("");
    setAcepta(false);
  }

  return (
    <div className="book">
      <div className="book-h">
        <span
          className="xs"
          style={{ letterSpacing: ".16em", textTransform: "uppercase", color: "var(--ink-soft)" }}
        >
          Reservar cita
        </span>
        <span className="bs" aria-hidden="true">
          {[1, 2, 3].map((n) => (
            <i key={n} className={paso >= n ? "on" : ""} />
          ))}
        </span>
      </div>
      <div className="book-b">
        {paso === 1 && (
          <div>
            <h3 style={{ fontSize: "1.25rem", marginBottom: 16 }}>¿Qué necesitas?</h3>
            {tratamientos.map((t) => (
              <button
                key={t.id}
                type="button"
                className="opt"
                aria-pressed={trat?.id === t.id}
                onClick={() => {
                  setTrat(t);
                  setPaso(2);
                }}
              >
                <span>
                  <span className="t">{t.nombre}</span>
                  <span className="d">{t.duracion_min} min</span>
                </span>
                <span className="p">{dinero(t.precio ?? 0)}</span>
              </button>
            ))}
          </div>
        )}

        {paso === 2 && (
          <div>
            <h3 style={{ fontSize: "1.25rem", marginBottom: 16 }}>¿Qué día y a qué hora?</h3>
            <div className="fld">
              <label htmlFor="r-fecha">Fecha</label>
              <input
                id="r-fecha"
                type="date"
                min={manana}
                max={maximo}
                value={fecha}
                onChange={(e) => elegirFecha(e.target.value)}
              />
            </div>
            {error && (
              <p role="alert" style={{ color: "#8C3A2E", marginTop: 12, fontSize: ".875rem" }}>
                {error}
              </p>
            )}
            {fecha && horas && horas.length === 0 && (
              <p className="small soft" style={{ marginTop: 16 }}>
                No hay horarios ese día. Prueba con otra fecha.
              </p>
            )}
            {horas && horas.length > 0 && (
              <div className="horas" role="group" aria-label="Horas disponibles">
                {horas.map((h) => (
                  <button
                    key={h}
                    type="button"
                    className="opt hora"
                    aria-pressed={inicio === h}
                    onClick={() => {
                      setInicio(h);
                      setPaso(3);
                    }}
                  >
                    {hora(h)}
                  </button>
                ))}
              </div>
            )}
            <button
              type="button"
              className="lnk small"
              style={{ marginTop: 20 }}
              onClick={() => setPaso(1)}
            >
              ← Cambiar tratamiento
            </button>
          </div>
        )}

        {paso === 3 && (
          <form onSubmit={enviar} noValidate>
            <h3 style={{ fontSize: "1.25rem" }}>Tus datos</h3>
            <p className="small soft" style={{ marginTop: 6 }}>
              {trat?.nombre} · {fecha} {inicio && hora(inicio)}
            </p>
            <div className="fld">
              <label htmlFor="r-nombre">Nombre</label>
              <input
                id="r-nombre"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                autoComplete="name"
                maxLength={80}
                required
              />
            </div>
            <div className="fld">
              <label htmlFor="r-cel">Celular (WhatsApp)</label>
              <input
                id="r-cel"
                inputMode="tel"
                value={celular}
                onChange={(e) => setCelular(e.target.value)}
                autoComplete="tel"
                placeholder="0991234567"
                required
              />
            </div>
            <label className="chk">
              <input
                type="checkbox"
                checked={acepta}
                onChange={(e) => setAcepta(e.target.checked)}
              />
              <span>
                Acepto que la clínica use mi nombre y celular solo para responder esta solicitud y
                coordinar la cita. Aviso de privacidad: borrador, pendiente de revisión legal.
              </span>
            </label>
            {error && (
              <p
                role="alert"
                className="err"
                style={{ color: "#8C3A2E", marginTop: 16, fontSize: ".875rem" }}
              >
                {error}
              </p>
            )}
            <div className="row" style={{ marginTop: 24, gap: "1.5rem" }}>
              <button type="submit" className="btn btn-1" disabled={pendiente}>
                {pendiente ? "Reservando…" : "Reservar cita"}
              </button>
              <button type="button" className="lnk small" onClick={() => setPaso(2)}>
                ← Atrás
              </button>
            </div>
          </form>
        )}

        {paso === 4 && (
          <div className="done" role="status">
            <div className="mk" />
            <h3>Cita reservada</h3>
            <p className="soft" style={{ margin: "12px auto 24px" }}>
              Tu {trat?.nombre?.toLowerCase()} quedó apartada para el {fecha} a las{" "}
              {inicio && hora(inicio)}. La clínica te escribirá por WhatsApp para confirmarla.
            </p>
            <button type="button" className="btn btn-2 btn-s" onClick={reiniciar}>
              Nueva reserva
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
