"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { crearCita, horasPanel } from "../actions";

type Opcion = { id: string; nombre: string };
const ZONA = "America/Guayaquil";
const hora = (iso: string) =>
  new Date(iso).toLocaleTimeString("es-EC", {
    timeZone: ZONA,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

const campo = "h-9 w-full border bg-transparent px-2 text-sm";

export function FormCita({
  pacientes,
  tratamientos,
}: {
  pacientes: Opcion[];
  tratamientos: Opcion[];
}) {
  const router = useRouter();
  const [pacienteId, setPacienteId] = useState("");
  const [tratamientoId, setTratamientoId] = useState("");
  const [fecha, setFecha] = useState("");
  const [horas, setHoras] = useState<string[] | null>(null);
  const [inicio, setInicio] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pendiente, iniciarTransicion] = useTransition();

  function cargarHoras(t: string, f: string) {
    setHoras(null);
    setInicio("");
    if (!t || !f) return;
    iniciarTransicion(async () => {
      const r = await horasPanel(t, f);
      if ("error" in r) setError(r.error);
      else setHoras(r.horas);
    });
  }

  function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    iniciarTransicion(async () => {
      const r = await crearCita({ pacienteId, tratamientoId, inicio });
      if ("error" in r) setError(r.error);
      else router.push("/panel/agenda");
    });
  }

  return (
    <form onSubmit={guardar} className="grid max-w-md gap-4" noValidate>
      <div className="grid gap-1">
        <Label htmlFor="c-pac">Paciente</Label>
        <select
          id="c-pac"
          className={campo}
          value={pacienteId}
          onChange={(e) => setPacienteId(e.target.value)}
        >
          <option value="">Elige…</option>
          {pacientes.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nombre}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-1">
        <Label htmlFor="c-trat">Tratamiento</Label>
        <select
          id="c-trat"
          className={campo}
          value={tratamientoId}
          onChange={(e) => {
            setTratamientoId(e.target.value);
            cargarHoras(e.target.value, fecha);
          }}
        >
          <option value="">Elige…</option>
          {tratamientos.map((t) => (
            <option key={t.id} value={t.id}>
              {t.nombre}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-1">
        <Label htmlFor="c-fecha">Fecha</Label>
        <input
          id="c-fecha"
          type="date"
          className={campo}
          value={fecha}
          onChange={(e) => {
            setFecha(e.target.value);
            cargarHoras(tratamientoId, e.target.value);
          }}
        />
      </div>
      <div className="grid gap-1">
        <Label htmlFor="c-hora">Hora</Label>
        <select
          id="c-hora"
          className={campo}
          value={inicio}
          onChange={(e) => setInicio(e.target.value)}
          disabled={!horas}
        >
          <option value="">{horas?.length === 0 ? "Sin horarios ese día" : "Elige…"}</option>
          {horas?.map((h) => (
            <option key={h} value={h}>
              {hora(h)}
            </option>
          ))}
        </select>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" disabled={pendiente}>
        {pendiente ? "Guardando…" : "Crear cita"}
      </Button>
    </form>
  );
}
