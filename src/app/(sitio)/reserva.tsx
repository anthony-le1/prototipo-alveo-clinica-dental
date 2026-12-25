"use client";

import { useState, useTransition } from "react";
import { dinero } from "@/lib/sitio/datos";
import { solicitarCita } from "./actions";

type Trat = {
  id: string | null;
  nombre: string | null;
  descripcion: string | null;
  precio: number | null;
  duracion_min: number | null;
};

const FRANJAS = ["Por la mañana", "Por la tarde", "Sin preferencia"];

export function Reserva({ tratamientos }: { tratamientos: Trat[] }) {
  const [paso, setPaso] = useState(1);
  const [trat, setTrat] = useState<Trat | null>(null);
  const [franja, setFranja] = useState<string | null>(null);
  const [nombre, setNombre] = useState("");
  const [celular, setCelular] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [acepta, setAcepta] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendiente, iniciarTransicion] = useTransition();

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    iniciarTransicion(async () => {
      const r = await solicitarCita({
        nombre,
        celular,
        tratamientoId: trat?.id ?? null,
        preferencia: franja ?? "",
        mensaje,
        acepta: acepta as true,
      });
      if ("error" in r) setError(r.error);
      else setPaso(4);
    });
  }

  function reiniciar() {
    setPaso(1);
    setTrat(null);
    setFranja(null);
    setNombre("");
    setCelular("");
    setMensaje("");
    setAcepta(false);
  }

  return (
    <div className="book">
      <div className="book-h">
        <span
          className="xs"
          style={{ letterSpacing: ".16em", textTransform: "uppercase", color: "var(--ink-soft)" }}
        >
          Solicitar cita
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
            <h3 style={{ fontSize: "1.25rem", marginBottom: 16 }}>¿Cuándo te viene mejor?</h3>
            {FRANJAS.map((f) => (
              <button
                key={f}
                type="button"
                className="opt"
                aria-pressed={franja === f}
                onClick={() => {
                  setFranja(f);
                  setPaso(3);
                }}
              >
                <span className="t">{f}</span>
              </button>
            ))}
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
              {trat?.nombre} · {franja}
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
            <div className="fld">
              <label htmlFor="r-msg">Comentario (opcional)</label>
              <textarea
                id="r-msg"
                rows={2}
                value={mensaje}
                onChange={(e) => setMensaje(e.target.value)}
                maxLength={500}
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
                {pendiente ? "Enviando…" : "Enviar solicitud"}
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
            <h3>Solicitud enviada</h3>
            <p className="soft" style={{ margin: "12px auto 24px" }}>
              La clínica te escribirá por WhatsApp para confirmar el horario de tu{" "}
              {trat?.nombre?.toLowerCase()}.
            </p>
            <button type="button" className="btn btn-2 btn-s" onClick={reiniciar}>
              Nueva solicitud
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
